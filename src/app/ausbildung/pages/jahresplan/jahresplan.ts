import { CdkDragDrop, CdkDropListGroup } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  isDevMode,
  signal,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { StatusChip, type StatusAnzeige } from '../../../kern/status-chip/status-chip';
import { HiorgEbenenAuswahl } from '../../components/hiorg-ebenen-auswahl/hiorg-ebenen-auswahl';
import { MonatsNavigation } from '../../components/monats-navigation/monats-navigation';
import { AuswertungPanel } from '../../components/auswertung-panel/auswertung-panel';
import { BacklogPanel } from '../../components/backlog-panel/backlog-panel';
import { DatumDialog, DatumDialogDaten } from '../../components/datum-dialog/datum-dialog';
import { KatsPanel } from '../../components/kats-panel/kats-panel';
import { KatsAusbildungsplan } from '../../components/kats-ausbildungsplan/kats-ausbildungsplan';
import { AgendaFilter } from '../../components/agenda-filter/agenda-filter';
import { Agendaliste } from '../../components/agendaliste/agendaliste';
import {
  AblageAufTag,
  AblageAufTermin,
  Monatsansicht,
} from '../../components/monatsansicht/monatsansicht';
import { JahresplanDruckDienst } from '../../services/jahresplan-druck.service';
import { Jahresraster } from '../../components/jahresraster/jahresraster';
import { Jahresueberblick } from '../../components/jahresueberblick/jahresueberblick';
import {
  TerminDialogDaten,
  oeffneTerminDialog,
} from '../../components/termin-dialog/termin-dialog';
import { BUNDESLAENDER, BundeslandCode } from '../../data/bundeslaender';
import { WOCHENTAG_OPTIONEN, diensttagName } from '../../../kern/kalender/wochentage';
import { HiorgEintrag, istMehrtaegig } from '../../models/hiorg-kalender.model';
import { Kategorie, Termin, leererTermin } from '../../models/plan.model';
import { TypFilter } from '../../services/agenda';
import { DiensttagService } from '../../services/diensttag.service';
import {
  HiorgAbweichung,
  HiorgTagesAbgleich,
  baueHiorgAbgleich,
} from '../../services/hiorg-abgleich';
import { HiorgKalenderService } from '../../services/hiorg-kalender.service';
import { FeiertagService } from '../../services/feiertage.service';
import {
  PlanSlot,
  WochenZeile,
  baueWochenraster,
  naechsteLuecke,
} from '../../services/plan-raster';
import {
  HiorgEbene,
  HiorgTagesKarte,
  LEERER_TAGESINHALT,
  MAX_KARTEN_PRO_TAG,
  TagesInhalt,
  baueTagesInhalt,
} from '../../services/tages-inhalt';
import { PlanStore } from '../../services/plan-store';
import { RueckgaengigDienst } from '../../services/rueckgaengig-dienst';
import { TerminLoeschenDienst } from '../../services/termin-loeschen';
import { KalenderDatenService } from '../../services/kalender-daten.service';
import { KalenderKonfliktFehler } from '../../storage/kalender-storage';
import { dateiHerunterladen } from '../../../kern/storage/datei-storage';
import { RouterLink } from '@angular/router';
import {
  WOCHENTAGE_ISO,
  Wochentag,
  formatiereDatum,
  heuteIso,
  jahrVon,
  monatIndex,
} from '../../../kern/kalender/datum';
import { Suchfeld } from '../../../kern/suchfeld/suchfeld';
import { MeldungsDienst, type MeldungArt } from '../../../kern/zustand/zustand';
import { schmalerBildschirm } from '../../../kern/schmaler-bildschirm';
import { Filterbereich } from '../../../kern/filterbereich/filterbereich';
import { HilfeKnopf } from '../../../kern/hilfe/hilfe-knopf/hilfe-knopf';
import { HilfeDienst } from '../../../kern/hilfe/hilfe-dienst';

/** Hauptansicht: Wochenraster links, Ideen/Auswertung/KatS-A-Plan rechts. */
@Component({
  selector: 'app-jahresplan',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HilfeKnopf,
    Filterbereich,
    Suchfeld,
    StatusChip,
    HiorgEbenenAuswahl,
    MonatsNavigation,
    AgendaFilter,
    Agendaliste,
    AuswertungPanel,
    BacklogPanel,
    CdkDropListGroup,
    KatsPanel,
    MatButtonModule,
    MatButtonToggleModule,
    MatChipsModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTabsModule,
    MatToolbarModule,
    MatTooltipModule,
    Monatsansicht,
    Jahresueberblick,
    Jahresraster,
    KatsAusbildungsplan,
    RouterLink,
  ],
  templateUrl: './jahresplan.html',
  styleUrl: './jahresplan.less',
  host: {
    '(window:keydown)': 'tastendruck($event)',
    '(window:beforeunload)': 'vorVerlassen($event)',
  },
})
export class Jahresplan {
  protected readonly hilfe = inject(HilfeDienst);
  private readonly dialog = inject(MatDialog);
  private readonly dialogDienst = inject(DialogDienst);
  private readonly meldungen = inject(MeldungsDienst);
  private readonly terminLoeschen = inject(TerminLoeschenDienst);
  private readonly jahresplanDruck = inject(JahresplanDruckDienst);
  private readonly rueckgaengig = inject(RueckgaengigDienst);
  readonly store = inject(PlanStore);
  readonly kalender = inject(KalenderDatenService);
  readonly feiertage = inject(FeiertagService);
  readonly diensttagService = inject(DiensttagService);
  readonly hiorg = inject(HiorgKalenderService);
  private readonly destroyRef = inject(DestroyRef);

  /** Blendet den Testdaten-Knopf nur in der Entwicklung ein, nie im Produktivbuild. */
  readonly entwicklungsmodus = isDevMode();

  readonly bundeslaender = BUNDESLAENDER;
  readonly wochentagOptionen = WOCHENTAG_OPTIONEN;
  readonly bundeslandName = computed(
    () => BUNDESLAENDER.find((l) => l.code === this.feiertage.bundesland())?.name ?? '',
  );
  readonly wochentageIso = WOCHENTAGE_ISO;
  readonly beschaeftigt = this.kalender.beschaeftigt;

  readonly heute = heuteIso();

  /**
   * Angezeigter Monat (`0..11`) oder `null` für das ganze Jahr. Der Plan startet
   * im laufenden Monat, statt den Nutzer jedes Mal aus dem Januar herausscrollen
   * zu lassen.
   */
  readonly monat = signal<number | null>(monatIndex(heuteIso()));

  readonly suche = signal('');
  readonly nurLuecken = signal(false);
  /** Zeigt nur Wochen mit einer HiOrg-Namensabweichung. */
  readonly nurAbweichungen = signal(false);
  /** Für den Knopf „Filter (n)“ am Handy. */
  readonly anzahlFilter = computed(
    () =>
      [
        this.nurLuecken(),
        this.nurAbweichungen(),
        this.suche().trim() !== '',
        // Kategorie und Typ wirken nur in der Liste.
        this.ansicht() === 'liste' && this.agendaKategorien().size > 0,
        this.ansicht() === 'liste' && this.agendaTyp() !== 'alle',
      ].filter(Boolean).length,
  );
  /** Am Handy stehen Kategorie und Typ der Liste mit im Filterbereich. */
  protected readonly schmal = schmalerBildschirm();
  /** Nur auf schmalen Bildschirmen relevant: Plan und Seitenleiste teilen sich dort den Platz. */
  readonly mobilAnsicht = signal<'plan' | 'liste'>('plan');

  /**
   * Ansicht des Kalenders: `monat` (Monatsraster mit Tagesagenda) oder `liste`
   * (Agendaliste). Auf schmalen Bildschirmen startet die Liste, sonst das Raster.
   * Bewusst nur für diese Sitzung – eine Ansichtseinstellung wird nirgends persistiert.
   */
  readonly ansicht = signal<'monat' | 'liste' | 'jahr' | 'kats'>(startAnsicht());
  /** Monat und Liste teilen Filter, Monatsnavigation und Suche; Jahr und KatS zeigen immer alles. */
  readonly istTerminAnsicht = computed(
    () => this.ansicht() === 'monat' || this.ansicht() === 'liste',
  );
  /**
   * Umfang der Jahresansicht: nur die Diensttage (Jahresüberblick) oder alle Termine samt
   * HiOrg-Einträgen und Feiertagen (Jahresraster). Nur für diese Sitzung.
   */
  readonly jahresUmfang = signal<'dienstabende' | 'alle'>('alle');
  /** Die Jahresansicht „Alle Termine“ braucht die HiOrg-Einträge des ganzen Jahres. */
  readonly zeigtJahresraster = computed(
    () => this.ansicht() === 'jahr' && this.jahresUmfang() === 'alle',
  );
  /** Filter der Agendaliste; leer bedeutet alle Kategorien. Nur für diese Sitzung. */
  readonly agendaKategorien = signal<ReadonlySet<Kategorie>>(new Set());
  readonly agendaTyp = signal<TypFilter>('alle');

  /**
   * Wie dicht die HiOrg-Ebene im Raster steht. Voreinstellung `gesammelt`: an
   * Tagen mit mehreren Diensten bleibt der eigene Plan sichtbar, statt unter
   * einer Kette von Fremdkarten zu verschwinden. Bewusst nur für diese Sitzung
   * – eine Ansichtseinstellung wird nirgends persistiert.
   */
  readonly hiorgEbene = signal<HiorgEbene>('gesammelt');
  readonly maxKartenProTag = MAX_KARTEN_PRO_TAG;

  /**
   * Ob die Ideensammlung (Offene Ideen/Auswertung/KatS-A-Plan) eingeklappt ist, um dem
   * Wochenraster Platz zu machen. Startet immer eingeklappt, damit der Kalender gleich
   * die volle Breite bekommt; folgt danach nur noch dem manuellen Umschalten (und, bis
   * dahin, weiterhin der Fensterbreite auf schmalen Desktop-/Tablet-Bildschirmen).
   */
  readonly seitenleisteEingeklappt = signal(true);
  private seitenleisteManuellGesetzt = false;

  /** Zeigt der Plan gerade den laufenden Monat des laufenden Jahres? */
  readonly imAktuellenMonat = computed(
    () => this.store.jahr() === jahrVon(this.heute) && this.monat() === monatIndex(this.heute),
  );

  /**
   * Kurzstatus der HiOrg-Verbindung für die Kopfleiste – deutlich sichtbar statt
   * nur im Overflow-Menü lesbar. Die vier Zustände von `HiorgKalenderService`
   * decken sich mit dem Fußzeilentext dort; hier kommt Symbol/„lädt"-Fall hinzu.
   */
  readonly hiorgStatus = computed<StatusAnzeige>(() => {
    if (this.hiorg.laedt()) {
      return {
        icon: 'cloud_sync',
        text: 'HiOrg wird geladen…',
        tooltip: 'HiOrg-Termine werden gerade abgerufen',
      };
    }
    switch (this.hiorg.zustand()) {
      case 'geladen':
        return {
          icon: 'cloud_done',
          text: 'HiOrg verbunden',
          tooltip: `HiOrg-Kalenderfeed verbunden, ${this.hiorg.eintraege().length} Termine geladen – zum Neuladen klicken`,
        };
      case 'nicht-konfiguriert':
        return {
          icon: 'cloud_off',
          text: 'HiOrg nicht eingerichtet',
          tooltip: 'Der HiOrg-Kalenderfeed ist noch nicht eingerichtet',
        };
      case 'fehler':
        return {
          icon: 'cloud_alert',
          text: 'HiOrg-Fehler',
          tooltip: this.hiorg.fehler() || 'HiOrg-Termine sind nicht abrufbar',
        };
      default:
        return {
          icon: 'cloud_queue',
          text: 'HiOrg noch nicht abgerufen',
          tooltip: 'HiOrg-Termine wurden noch nicht abgerufen – zum Laden klicken',
        };
    }
  });

  /**
   * Kurzstatus der Kalender-Datenbank neben dem HiOrg-Chip. Löst die frühere
   * Quellenanzeige (Excel-Datei in NextCloud oder lokal) ab.
   */
  readonly datenbankStatus = computed<StatusAnzeige>(() => {
    switch (this.kalender.zustand()) {
      case 'laedt':
        return {
          icon: 'sync',
          text: 'Datenbank lädt…',
          tooltip: 'Der Kalender wird aus der Datenbank geladen',
        };
      case 'verbunden':
        return {
          icon: 'storage',
          text: 'Datenbank verbunden',
          tooltip: 'Kalender-Datenbank verbunden – zum Neuladen klicken',
        };
      case 'nicht-eingerichtet':
        return {
          icon: 'cloud_off',
          text: 'Datenbank nicht eingerichtet',
          tooltip: 'Die Kalender-Datenbank ist am Worker noch nicht eingerichtet',
        };
      case 'fehler':
        return {
          icon: 'error_outline',
          text: 'Datenbank-Fehler',
          tooltip:
            this.kalender.fehler() || 'Der Kalender ist nicht abrufbar – zum Neuladen klicken',
        };
      default:
        return {
          icon: 'storage',
          text: 'Datenbank noch nicht abgerufen',
          tooltip: 'Der Kalender wurde noch nicht geladen – zum Laden klicken',
        };
    }
  });
  readonly kannSpeichern = computed(() => this.kalender.zustand() === 'verbunden');
  readonly diensttagLabel = computed(() => diensttagName(this.diensttagService.wochentag()));
  readonly verfuegbareJahre = this.kalender.verfuegbareJahre;
  readonly laufendesJahr = jahrVon(heuteIso());
  readonly naechstesJahr = computed(
    () => Math.max(this.store.jahr(), ...this.verfuegbareJahre()) + 1,
  );

  /** Vollständiges Wochenraster: jede Kalenderwoche mit allen 7 Tagen. */
  readonly wochen = computed<WochenZeile[]>(() =>
    baueWochenraster(
      this.store.jahr(),
      this.store.termine(),
      this.feiertage.feiertage(),
      this.diensttagService.wochentag(),
    ),
  );

  /**
   * Diensttage im Plan-Jahr. Das Wochenraster zeigt an den Rändern auch ein paar
   * Tage des Nachbarjahres (vollständige Wochenzeilen) – die zählen hier nicht
   * mit, sonst käme z. B. ein Jahr mit 52 Montagen fälschlich auf 53.
   */
  readonly diensttagSlots = computed<PlanSlot[]>(() =>
    this.wochen()
      .flatMap((w) => w.tage)
      .filter((s) => s.istDiensttag && s.imJahr),
  );
  readonly luecken = computed(() => this.diensttagSlots().filter((s) => s.luecke));
  readonly belegteDiensttage = computed(() => this.diensttagSlots().length - this.luecken().length);

  /**
   * HiOrg-Termine neben den Plan-Terminen desselben Tages. Rein abgeleitet – die
   * Kalender-Datenbank bleibt unberührt, der Feed wird nirgends hineingeschrieben.
   */
  readonly hiorgAbgleich = computed(() =>
    baueHiorgAbgleich(this.hiorg.eintraege(), this.store.termine(), this.store.jahr()),
  );

  /**
   * Karten je Tag, gedeckelt auf `MAX_KARTEN_PRO_TAG`.
   *
   * Eine Wochenzeile ist **eine** Gitterzeile: Ohne Deckelung bestimmt der
   * vollste Tag ihre Höhe, und sechs leere Nachbartage wachsen mit. Was nicht
   * mehr in die Zelle passt, steckt hinter „+N weitere" im Tagesdetail.
   */
  readonly tagesInhalte = computed<ReadonlyMap<string, TagesInhalt>>(() => {
    const abgleich = this.hiorgAbgleich();
    const ebene = this.hiorgEbene();
    const inhalte = new Map<string, TagesInhalt>();
    for (const woche of this.wochen()) {
      for (const slot of woche.tage) {
        // Randtage des Nachbarjahres tragen keine HiOrg-Ebene, nur zur Orientierung.
        const tag = slot.imJahr ? (abgleich.nachDatum.get(slot.datum) ?? null) : null;
        const hiorg: HiorgTagesKarte[] = tag
          ? tag.eintraege
              .filter((eintrag) => !this.istBereitsAufTerminKarte(tag, eintrag))
              .map((eintrag) => ({
                eintrag,
                abweichungen: this.abweichungenFuer(tag, eintrag),
                ohneGegenstueck: this.istOhneGegenstueck(tag, eintrag),
              }))
          : [];
        inhalte.set(slot.datum, baueTagesInhalt(slot.termine, hiorg, ebene, MAX_KARTEN_PRO_TAG));
      }
    }
    return inhalte;
  });

  readonly sichtbareWochen = computed<WochenZeile[]>(() => {
    const suche = this.suche().trim().toLowerCase();
    const nurLuecken = this.nurLuecken();
    const nurAbweichungen = this.nurAbweichungen();
    const abgleich = this.hiorgAbgleich();
    // Eine Suche greift bewusst über das ganze Jahr: sonst blieben Treffer in
    // anderen Monaten unsichtbar, ohne dass das erkennbar wäre.
    const monat = suche ? null : this.monat();
    return this.wochen().filter((woche) => {
      if (monat !== null && !woche.tage.some((t) => t.imJahr && monatIndex(t.datum) === monat)) {
        return false;
      }
      if (nurLuecken && woche.luecken === 0) {
        return false;
      }
      if (
        nurAbweichungen &&
        !woche.tage.some((slot) => abgleich.tageMitAbweichung.has(slot.datum))
      ) {
        return false;
      }
      if (!suche) {
        return true;
      }
      return woche.tage.some(
        (slot) =>
          slot.termine.some(({ termin: t }) =>
            [t.thema, t.hinweis, t.ausbilder, t.katsTitel, t.kategorie]
              .join(' ')
              .toLowerCase()
              .includes(suche),
          ) ||
          // Die HiOrg-Ebene ist immer eingeblendet und muss darum auch auffindbar sein.
          (abgleich.nachDatum.get(slot.datum)?.eintraege ?? []).some((e) =>
            e.name.toLowerCase().includes(suche),
          ),
      );
    });
  });

  constructor() {
    // Die Feiertage hängen am Jahr des Plans und am gewählten Bundesland.
    effect(() => {
      this.feiertage.bundesland();
      void this.feiertage.lade(this.store.jahr());
    });

    // Beim Wechsel des Jahresblatts den Monat mitführen: im laufenden Jahr der
    // laufende Monat, sonst der Januar – nie ein leerer Ausschnitt.
    effect(() => {
      const jahr = this.store.jahr();
      untracked(() => {
        if (this.monat() !== null) {
          this.monat.set(jahr === jahrVon(this.heute) ? monatIndex(this.heute) : 0);
        }
      });
    });

    // Ab einer gewissen Fensterbreite klappt die Ideensammlung automatisch zusammen,
    // damit das Wochenraster genug Platz behält. Nach einem manuellen Umschalten
    // überschreibt die Fensterbreite die Nutzerwahl nicht mehr.
    const medium = schmalesFensterMedium();
    if (medium) {
      const anwenden = (): void => {
        if (!this.seitenleisteManuellGesetzt) {
          this.seitenleisteEingeklappt.set(medium.matches);
        }
      };
      medium.addEventListener('change', anwenden);
      this.destroyRef.onDestroy(() => medium.removeEventListener('change', anwenden));
    }

    // Die HiOrg-API kann pro Abruf nur vorwärts oder zurück schauen (Worker-Defizit).
    // Der Client übergibt deshalb bei jedem Wechsel des angeschauten Monats den
    // Monat mit, damit der Worker die passende Richtung wählt.
    effect(() => {
      const jahr = this.store.jahr();
      const monat = this.monat();
      if (this.zeigtJahresraster()) {
        void this.hiorg.ladeJahr(jahr);
        return;
      }
      void this.hiorg.lade({ monat: this.angeschauterMonatIso(jahr, monat) });
    });

    // Wie der HiOrg-Feed wird der Kalender direkt aus der Datenbank geladen. Nicht,
    // solange ungespeicherte Änderungen bestehen (Rückkehr aus einem anderen Modul)
    // oder der Kalender bereits verbunden ist und Daten zeigt.
    if (
      !this.store.ungespeichert() &&
      !this.beschaeftigt() &&
      (this.kalender.zustand() !== 'verbunden' || !this.store.hatDaten())
    ) {
      void this.autoLaden();
    }
  }

  /**
   * Ein Fehlschlag ist nie blockierend: „nicht eingerichtet“ zeigt der
   * Datenbank-Chip, jeder andere Fehler kommt zusätzlich als Meldung.
   */
  private async autoLaden(): Promise<void> {
    try {
      await this.kalender.laden();
    } catch (ursache) {
      if (this.kalender.zustand() === 'nicht-eingerichtet') {
        return;
      }
      this.melde(fehlertext(ursache), 'fehler');
    }
  }

  /** HiOrg-Einträge dieses Tages, `null` ohne Treffer. */
  hiorgTag(datum: string): HiorgTagesAbgleich | null {
    return this.hiorgAbgleich().nachDatum.get(datum) ?? null;
  }

  /** Die Karten dieses Tages; leer für Tage ohne Eintrag. */
  tagesInhalt(datum: string): TagesInhalt {
    return this.tagesInhalte().get(datum) ?? LEERER_TAGESINHALT;
  }

  abweichungenFuer(tag: HiorgTagesAbgleich, eintrag: HiorgEintrag): HiorgAbweichung[] {
    return tag.abweichungen.filter((a) => a.hiorg.schluessel === eintrag.schluessel);
  }

  istOhneGegenstueck(tag: HiorgTagesAbgleich, eintrag: HiorgEintrag): boolean {
    return tag.ohneGegenstueck.some((e) => e.schluessel === eintrag.schluessel);
  }

  /**
   * Ein exakter Treffer erscheint bereits als Verknüpfungssymbol auf der
   * Termin-Karte – die HiOrg-Karte daneben würde denselben Termin doppelt zeigen.
   */
  istBereitsAufTerminKarte(tag: HiorgTagesAbgleich, eintrag: HiorgEintrag): boolean {
    for (const treffer of tag.treffer.values()) {
      if (treffer.schluessel === eintrag.schluessel) {
        return true;
      }
    }
    return false;
  }

  /** HiOrg-Eintrag, dessen Name exakt zu diesem Termin passt – `null` ohne Treffer. */
  hiorgTreffer(terminId: string): HiorgEintrag | null {
    return this.hiorgAbgleich().terminNachId.get(terminId) ?? null;
  }

  async hiorgNeuLaden(): Promise<void> {
    await this.hiorg.lade({
      monat: this.angeschauterMonatIso(this.store.jahr(), this.monat()),
      erzwingen: true,
    });
    this.melde(
      this.hiorg.zustand() === 'geladen'
        ? `${this.hiorg.eintraege().length} HiOrg-Termine geladen.`
        : this.hiorg.fehler() || 'Der HiOrg-Kalenderfeed ist noch nicht eingerichtet.',
      this.hiorg.zustand() === 'fehler' ? 'fehler' : 'info',
    );
  }

  /**
   * `JJJJ-MM` des gerade angeschauten Monats für den HiOrg-Abruf. Bei „Ganzes
   * Jahr" (`monat === null`) gilt dieselbe Auswahl wie beim automatischen
   * Zurücksetzen des Monats beim Jahreswechsel: laufender Monat im laufenden
   * Jahr, sonst Januar – nie ein beliebiger Ausschnitt.
   */
  private angeschauterMonatIso(jahr: number, monat: number | null): string {
    const index = monat ?? (jahr === jahrVon(this.heute) ? monatIndex(this.heute) : 0);
    return `${jahr}-${String(index + 1).padStart(2, '0')}`;
  }

  /**
   * Nur für die manuelle Sichtprüfung im Entwicklungsbuild: lädt die anonymisierte
   * Testantwort in `public/testdaten/` statt des echten HiOrg-Feeds, damit sich
   * Darstellungsfragen (Textumbruch, Ellipsen, Layout im Wochenraster) ohne
   * eingerichteten Worker reproduzieren lassen.
   */
  async hiorgTestdatenLaden(): Promise<void> {
    await this.hiorg.ladeTestdaten();
    this.melde(
      this.hiorg.zustand() === 'geladen'
        ? `${this.hiorg.eintraege().length} HiOrg-Testtermine geladen.`
        : this.hiorg.fehler() || 'Testdaten konnten nicht geladen werden.',
      this.hiorg.zustand() === 'fehler' ? 'fehler' : 'info',
    );
  }

  /**
   * Werkzeug (a): Das Thema im Jahresdienstplan auf die HiOrg-Bezeichnung setzen.
   * Läuft über `aktualisiereTermin`, ist damit rückgängig zu machen und markiert
   * die Mappe als ungespeichert.
   */
  async uebernimmHiorgNamen(abweichung: HiorgAbweichung): Promise<void> {
    const stand = this.store.dokument();
    if (
      abweichung.terminThema.trim() &&
      !(await this.dialogDienst.bestaetigen(
        `Das Thema „${abweichung.terminThema}“ wird durch „${abweichung.hiorg.name}“ ersetzt.`,
        'Namen aus HiOrg übernehmen',
        'Übernehmen',
      ))
    ) {
      return;
    }
    if (this.store.dokument() !== stand) {
      await this.dialogDienst.hinweis(
        'Der Kalender wurde inzwischen geändert. Bitte prüfe den aktuellen Stand.',
      );
      return;
    }
    this.store.aktualisiereTermin(abweichung.terminId, { thema: abweichung.hiorg.name });
    this.rueckgaengig.melde('Thema aus HiOrg übernommen.');
  }

  /** Werkzeug (c): Aus einem HiOrg-Termin ohne Gegenstück einen Plantermin machen. */
  legeTerminAusHiorgAn(eintrag: HiorgEintrag): void {
    const terminId = this.store.fuegeTerminEin({
      ...leererTermin(eintrag.beginn),
      datumBis: istMehrtaegig(eintrag) ? eintrag.ende : null,
      beginnZeit: eintrag.beginnZeit,
      endeZeit: eintrag.endeZeit,
      typ: eintrag.art,
      thema: eintrag.name,
    });
    this.melde(`„${kurz(eintrag.name)}“ als Termin übernommen – bitte fachlich ergänzen.`);
    this.oeffneDialog({ terminId });
  }

  katsThema(termin: Termin) {
    return termin.katsThemaId
      ? (this.store.katsThemaNachId().get(termin.katsThemaId) ?? null)
      : null;
  }

  seitenleisteUmschalten(): void {
    this.seitenleisteManuellGesetzt = true;
    this.seitenleisteEingeklappt.update((wert) => !wert);
  }

  setzeBundesland(land: BundeslandCode): void {
    this.feiertage.setzeBundesland(land);
  }

  /** Wechselt den Diensttag und ergänzt sofort dessen fehlende Zeilen im Store. */
  setzeDiensttag(wochentag: Wochentag): void {
    this.diensttagService.setze(wochentag);
    const ergaenzt = this.store.ergaenzeFehlendeDiensttage(wochentag);
    if (ergaenzt) {
      this.melde(
        ergaenzt === 1
          ? `1 fehlender ${diensttagName(wochentag)} als Zeile ergänzt.`
          : `${ergaenzt} fehlende ${diensttagName(wochentag)}e als Zeilen ergänzt.`,
      );
    }
  }

  /** Druckt die Jahresansicht (alle Termine: ein Monat je Seite, Diensttage: eine Seite) beziehungsweise lädt das PDF herunter. */
  async jahresplanAusgeben(weg: 'drucken' | 'herunterladen'): Promise<void> {
    try {
      if (this.jahresUmfang() === 'dienstabende') {
        await this.jahresplanDruck.ueberblickAusgeben(
          this.store.jahr(),
          this.wochen(),
          this.hiorgAbgleich(),
          this.diensttagLabel(),
          weg,
        );
        return;
      }
      await this.jahresplanDruck.ausgeben(
        this.store.jahr(),
        this.wochen(),
        this.hiorgAbgleich(),
        weg,
      );
    } catch (ursache) {
      this.melde(
        `Der Jahresplan konnte nicht als PDF erzeugt werden: ${fehlertext(ursache)}`,
        'fehler',
      );
    }
  }

  /** Lädt dieselben Inhalte wie der Aushang als Excel-Datei herunter. */
  async jahresplanExcel(): Promise<void> {
    try {
      await this.jahresplanDruck.excelHerunterladen(
        this.store.jahr(),
        this.wochen(),
        this.hiorgAbgleich(),
        this.jahresUmfang(),
      );
    } catch (ursache) {
      this.melde(
        `Der Jahresplan konnte nicht als Excel-Datei erzeugt werden: ${fehlertext(ursache)}`,
        'fehler',
      );
    }
  }

  /** Klick im Jahresüberblick: den Monat des Tages in der Monatsansicht öffnen. */
  ueberblickTagGewaehlt(datum: string): void {
    this.monat.set(monatIndex(datum));
    this.ansicht.set('monat');
  }

  waehleMonat(monat: number | null): void {
    this.monat.set(monat);
  }

  /** Zurück zum laufenden Monat – bei Bedarf samt Wechsel ins laufende Jahr. */
  zumAktuellenMonat(): void {
    const jahr = jahrVon(this.heute);
    if (this.store.jahr() !== jahr && this.verfuegbareJahre().includes(jahr)) {
      this.kalender.waehleJahr(jahr);
    }
    this.monat.set(monatIndex(this.heute));
  }

  // ------------------------------------------------------------ Drag & Drop

  /**
   * Ablage auf einem Termin. Aus dem Plan gezogene Termine tauschen ihr Datum,
   * aus den Ideen gezogene Einträge übernehmen den Platz (der bisherige Termin
   * wandert dafür in die Ideen).
   */
  aufTerminAbgelegt(event: CdkDragDrop<unknown>, ziel: Termin): void {
    const gezogen = event.item.data as Termin;
    if (gezogen.id === ziel.id) {
      return;
    }
    if (gezogen.datum === null) {
      this.store.ausBacklogAufTermin(gezogen.id, ziel.id);
      this.rueckgaengig.melde(
        `„${kurz(gezogen.thema)}“ auf ${formatiereDatum(ziel.datum!)} eingeplant.`,
      );
    } else {
      this.store.tauscheDatum(gezogen.id, ziel.id);
    }
  }

  /** Ablage auf einem Tag ohne Eintrag – der Zug belegt das Datum einfach. */
  aufLeeremTagAbgelegt(event: CdkDragDrop<unknown>, datum: string): void {
    const gezogen = event.item.data as Termin;
    if (gezogen.datum === null) {
      this.store.ausBacklogAufDatum(gezogen.id, datum);
    } else {
      this.store.verschiebeAufDatum(gezogen.id, datum);
    }
    this.rueckgaengig.melde(`„${kurz(gezogen.thema)}“ auf ${formatiereDatum(datum)} gelegt.`);
  }

  // ----------------------------------------------------------------- Termine

  /**
   * „Verschieben nach Datum …“: das Gegenstück zum Ziehen für Tastatur und Touch. Wie beim
   * Ziehen tauscht ein belegter Zieltag das Datum mit seinem Termin, ein freier wird belegt.
   */
  terminVerschiebenNach(termin: Termin): void {
    this.dialog
      .open(DatumDialog, {
        data: { titel: 'Verschieben nach Datum', vorgabe: termin.datum } satisfies DatumDialogDaten,
      })
      .afterClosed()
      .subscribe((datum?: string) => {
        if (!datum || datum === termin.datum) {
          return;
        }
        const beleger = this.store.termine().find((t) => t.datum === datum && t.id !== termin.id);
        if (beleger) {
          this.store.tauscheDatum(termin.id, beleger.id);
          this.rueckgaengig.melde(
            `„${kurz(termin.thema)}“ auf ${formatiereDatum(datum)} verschoben, Termine getauscht.`,
          );
        } else {
          this.store.verschiebeAufDatum(termin.id, datum);
          this.rueckgaengig.melde(
            `„${kurz(termin.thema)}“ auf ${formatiereDatum(datum)} verschoben.`,
          );
        }
      });
  }

  neuerTermin(): void {
    this.dialog
      .open(DatumDialog, {
        data: { titel: 'Neuer Termin', vorgabe: heuteIso() } satisfies DatumDialogDaten,
      })
      .afterClosed()
      .subscribe((datum?: string) => {
        if (datum) {
          this.terminAnlegen(datum);
        }
      });
  }

  terminAnlegen(datum: string): void {
    this.oeffneDialog({ datum });
  }

  bearbeiten(id: string): void {
    this.oeffneDialog({ terminId: id });
  }

  private oeffneDialog(daten: TerminDialogDaten): void {
    oeffneTerminDialog(this.dialog, daten);
  }

  zuBacklog(termin: Termin): void {
    this.store.zuBacklog(termin.id);
    this.rueckgaengig.melde(
      `„${kurz(termin.thema || termin.hinweis)}“ in die offenen Ideen verschoben.`,
    );
  }

  loeschen(id: string): void {
    this.terminLoeschen.loesche(id);
  }

  /**
   * Legt eine offene Idee auf den nächsten Diensttag ohne Ausbildung: ab heute im
   * laufenden Jahr, sonst ab Jahresbeginn. Ein leerer Platzhaltertermin an diesem Tag
   * wird dabei befüllt statt doppelt belegt.
   */
  ideeAufNaechsteLuecke(idee: Termin): void {
    const jahr = this.store.jahr();
    const ab = jahr === jahrVon(this.heute) ? this.heute : `${jahr}-01-01`;
    const luecke = naechsteLuecke(this.wochen(), ab);
    if (!luecke) {
      this.melde('Keine Lücke mehr im Kalender – die Idee bleibt in den offenen Ideen.');
      return;
    }
    const platzhalter = luecke.termine.find((t) => !t.termin.thema.trim());
    if (platzhalter) {
      this.store.ausBacklogAufTermin(idee.id, platzhalter.termin.id);
    } else {
      this.store.ausBacklogAufDatum(idee.id, luecke.datum);
    }
    this.rueckgaengig.melde(
      `„${kurz(idee.thema)}“ auf ${formatiereDatum(luecke.datum)} eingeplant.`,
    );
  }

  /** Auswahl der Monatsansicht: Ablage auf einem anderen Termin. */
  terminAbgelegt(ablage: AblageAufTermin): void {
    this.aufTerminAbgelegt(ablage.event, ablage.ziel);
  }

  /** Auswahl der Monatsansicht: Ablage auf einem Tag ohne Plantermin. */
  tagAbgelegt(ablage: AblageAufTag): void {
    this.aufLeeremTagAbgelegt(ablage.event, ablage.datum);
  }

  // --------------------------------------------------------------- Persistenz

  /** Wechselt zu einem bereits vorhandenen Jahr des Kalenders. */
  waehleJahr(jahr: number): void {
    this.kalender.waehleJahr(jahr);
  }

  /**
   * Aus dem Jahresmenü: fragt vorher nach, weil sich ein angelegtes Jahr in der Oberfläche
   * nicht wieder entfernen lässt (nur ungespeichert über „Neu laden“).
   */
  async neuesJahrAnlegen(): Promise<void> {
    const jahr = this.naechstesJahr();
    if (
      await this.dialogDienst.bestaetigen(
        `Das Jahr ${jahr} wird mit leeren Listen angelegt. Nach dem Speichern lässt es sich in der Oberfläche nicht mehr entfernen.`,
        'Neues Jahr anlegen',
        'Anlegen',
      )
    ) {
      this.neuesJahr(jahr);
    }
  }

  /** Legt ein neues Jahr an und wechselt dorthin; gespeichert wird es mit „Speichern“. */
  neuesJahr(jahr = this.naechstesJahr()): void {
    this.kalender.neuesJahr(jahr);
    this.melde(`Neues Jahr ${jahr} angelegt – mit „Speichern“ in die Datenbank übernehmen.`);
  }

  async speichern(): Promise<void> {
    if (!this.kannSpeichern()) {
      this.melde(
        'Die Kalender-Datenbank ist nicht verbunden. Sichere deine Änderungen als Excel-Kopie.',
        'fehler',
      );
      return;
    }
    try {
      const { geschrieben } = await this.kalender.speichern();
      if (this.store.ungespeichert()) {
        this.melde(
          'Übertragener Stand gespeichert; weitere Änderungen sind noch ungespeichert.',
          'erfolg',
        );
      } else if (geschrieben) {
        this.melde('Gespeichert.', 'erfolg');
      } else {
        this.melde('Keine Änderungen zu speichern.');
      }
    } catch (ursache) {
      if (ursache instanceof KalenderKonfliktFehler) {
        await this.konfliktBehandeln(ursache);
        return;
      }
      // Wie im PEP-Editor: der lokale Stand bleibt erhalten, ein zweiter Versuch ist ein Klick.
      this.meldungen.fehler(`${fehlertext(ursache)} Deine Änderungen bleiben hier erhalten.`, {
        aktion: 'Erneut versuchen',
        beiAktion: () => void this.speichern(),
      });
    }
  }

  /**
   * HTTP 412: der lokale Stand bleibt unangetastet. Angeboten wird eine
   * Excel-Kopie; den gespeicherten Stand lädt die Person danach bewusst neu.
   */
  private async konfliktBehandeln(konflikt: KalenderKonfliktFehler): Promise<void> {
    if (
      await this.dialogDienst.bestaetigen(
        konflikt.message,
        'Kalender zwischenzeitlich geändert',
        'Excel-Kopie herunterladen',
      )
    ) {
      await this.herunterladen();
    }
  }

  /** Lokaler Rettungsweg: alle Jahre und Ideen als Excel-Datei; markiert nichts als gespeichert. */
  async herunterladen(): Promise<void> {
    const { daten, dateiname } = await this.kalender.exportieren();
    dateiHerunterladen(
      daten,
      dateiname,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }

  async neuLaden(): Promise<void> {
    const stand = this.store.dokument();
    if (
      this.store.ungespeichert() &&
      !(await this.dialogDienst.bestaetigen(
        'Ungespeicherte Änderungen verwerfen?',
        'Kalender neu laden',
        'Neu laden',
      ))
    )
      return;
    if (this.store.dokument() !== stand) {
      await this.dialogDienst.hinweis(
        'Der Kalender wurde inzwischen geändert. Bitte prüfe den aktuellen Stand.',
      );
      return;
    }
    try {
      const { meldungen } = await this.kalender.laden();
      this.melde(meldungen.length ? meldungen.join(' ') : 'Neu geladen.');
    } catch (ursache) {
      this.melde(fehlertext(ursache), 'fehler');
    }
  }

  // --------------------------------------------------------------- Sonstiges

  tastendruck(event: KeyboardEvent): void {
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }
    // Ein offener Dialog (etwa der Termin-Dialog) gehört sich selbst; Strg+S/Z/Y gälten
    // sonst für den Plan darunter.
    if (document.querySelector('.mat-mdc-dialog-container')) {
      return;
    }
    const taste = event.key.toLowerCase();
    // In Textfeldern gehört Strg+Z/Y dem Feld (natives Rückgängig), nicht dem Plan.
    if ((taste === 'z' || taste === 'y') && istTextEingabe(event.target)) {
      return;
    }
    if (taste === 's') {
      event.preventDefault();
      void this.speichern();
    } else if (taste === 'z' && !event.shiftKey) {
      event.preventDefault();
      this.store.rueckgaengig();
    } else if ((taste === 'z' && event.shiftKey) || taste === 'y') {
      event.preventDefault();
      this.store.wiederholen();
    }
  }

  vorVerlassen(event: BeforeUnloadEvent): void {
    if (this.store.ungespeichert()) {
      event.preventDefault();
    }
  }

  private melde(text: string, art: MeldungArt = 'info'): void {
    this.meldungen.zeige(art, text);
  }
}

function istTextEingabe(ziel: EventTarget | null): boolean {
  return (
    ziel instanceof HTMLElement &&
    (ziel.isContentEditable || ziel.closest('input, textarea, select') !== null)
  );
}

function kurz(text: string): string {
  const einzeilig = text.replace(/\s+/g, ' ').trim();
  return einzeilig.length > 42 ? `${einzeilig.slice(0, 40)}…` : einzeilig || 'Eintrag';
}

function fehlertext(ursache: unknown): string {
  return ursache instanceof Error ? ursache.message : String(ursache);
}

/** Schmale Bildschirme starten mit der Agendaliste, breite mit dem Monatsraster. */
function startAnsicht(): 'monat' | 'liste' {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 780px)').matches
    ? 'liste'
    : 'monat';
}

/** `null` in Testumgebungen ohne `window.matchMedia`, sonst die Medienabfrage für schmale Fenster. */
function schmalesFensterMedium(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 1150px)')
    : null;
}
