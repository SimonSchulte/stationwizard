import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { GruppenFilter } from '../../../kern/hiorg/gruppen-filter/gruppen-filter';
import { gruppenSammeln, passtZuGruppen } from '../../../kern/hiorg/gruppen';
import {
  formatiereDatum,
  heuteIso,
  isoZuLokalesDatum,
  lokalesDatumZuIso,
} from '../../../kern/kalender/datum';
import { provideDeutschesDatum } from '../../../kern/kalender/deutsches-datum';
import { HiorgPersonalService, type HiorgPerson } from '../../../kern/hiorg/hiorg-personal.service';
import { HiorgVerbinden } from '../../../kern/hiorg/hiorg-verbinden/hiorg-verbinden';
import { dateiHerunterladen } from '../../../kern/storage/datei-storage';
import {
  fuehrerscheinnummerPruefzifferGueltig,
  type PruefzifferErgebnis,
} from '../../services/fuehrerschein-pruefziffer';
import {
  FUEHRERSCHEIN_DOKUMENT_MEDIENTYP,
  fuehrerscheinDokumentFuellen,
  type FuehrerscheinDokumentZeile,
} from '../../services/fuehrerschein-dokument';
import { fuehrerscheindatumAnzeige } from '../../services/fuehrerschein-anzeige';
import {
  NummerScanner,
  type GeleseneBehoerde,
} from '../../components/nummer-scanner/nummer-scanner';
import { BehoerdeFeld } from '../../components/behoerde-feld/behoerde-feld';
import { PruefStatus } from '../../components/pruef-status/pruef-status';
import {
  FuehrerscheinAngabenService,
  pruefTag,
  type FuehrerscheinPruefung,
} from '../../services/fuehrerschein-angaben.service';
import { FuehrerscheinPruefungenStore } from '../../services/fuehrerschein-pruefungen.store';
import {
  FuehrerscheinVorlageService,
  type FuehrerscheinVorlageMetadaten,
} from '../../services/fuehrerschein-vorlage.service';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { Namensverzeichnis } from '../../../kern/namensverzeichnis';
import { WorkerFehler } from '../../../kern/worker-client';
import { MeldungsDienst } from '../../../kern/zustand/meldungs-dienst';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Leerzustand, Meldung } from '../../../kern/zustand/zustand';
import { Suchfeld } from '../../../kern/suchfeld/suchfeld';
import { Filterbereich } from '../../../kern/filterbereich/filterbereich';

/**
 * Führerscheinliste: dieselbe organisationsweite HiOrg-Personalabfrage wie
 * `PersonalUebersicht`, hier auf Name und Fahrerlaubnis zugeschnitten – mit
 * Download als ausgefülltes Word-Dokument (aus der im Verwaltungsbereich
 * hinterlegten Vorlage, siehe `fuehrerschein-vorlage.service.ts` und
 * `fuehrerschein-dokument.ts`). Eigene Seite statt zusätzlicher Spalten in
 * der allgemeinen Übersicht, damit Führerscheinnummern dort nicht
 * standardmäßig sichtbar sind. Ein eigener Abruf beim Öffnen statt eines
 * geteilten Zwischenspeichers: die Daten sollen nicht länger als nötig im
 * Speicher bleiben (siehe `AbrufPuffer`-Dokumentation zur bewussten
 * Nichtnutzung hier). Die ausstellende Behörde kennt HiOrg nicht; sie liegt je HiOrg-Id in der
 * eigenen Datenbank (`fuehrerschein-angaben.service.ts`) und wird hier erfasst, ebenso die in der
 * App erfassten Prüfungen (`fuehrerschein-pruefungen.store.ts`).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-fuehrerscheinliste',
  imports: [
    BehoerdeFeld,
    NummerScanner,
    PruefStatus,
    MatDatepickerModule,
    MatMenuModule,
    MatButtonToggleModule,
    Filterbereich,
    Suchfeld,
    Leerzustand,
    Meldung,
    Ladeanzeige,
    Seitenkopf,
    GruppenFilter,
    HiorgVerbinden,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
    RouterLink,
  ],
  providers: [provideDeutschesDatum()],
  templateUrl: './fuehrerscheinliste.html',
  styleUrl: './fuehrerscheinliste.less',
})
export class Fuehrerscheinliste implements OnInit {
  private readonly hiorg = inject(HiorgPersonalService);
  private readonly vorlageDienst = inject(FuehrerscheinVorlageService);
  private readonly angabenDienst = inject(FuehrerscheinAngabenService);

  private readonly dialog = inject(DialogDienst);
  private readonly meldungen = inject(MeldungsDienst);
  private readonly namen = inject(Namensverzeichnis);
  readonly pruefungen = inject(FuehrerscheinPruefungenStore);

  readonly spalten = [
    'name',
    'erfasst',
    'hiorgPruefung',
    'gruppen',
    'klassen',
    'beschraenkung',
    'nummer',
    'datum',
    'behoerde',
  ];
  readonly verbindung = this.hiorg.verbindung;
  readonly laedt = signal(false);
  readonly fehler = signal('');
  readonly personen = signal<HiorgPerson[]>([]);
  readonly suche = signal('');
  /** Die Kamera sucht in allen Personen mit Nummer, unabhängig von Suche und Filter. */
  readonly scannerOffen = signal(false);
  readonly mitNummer = computed(() => this.personen().filter((person) => this.hatNummer(person)));

  readonly vorlage = signal<FuehrerscheinVorlageMetadaten | null>(null);
  readonly vorlageLaedt = signal(false);
  readonly dokumentWirdErstellt = signal(false);
  readonly dokumentFehler = signal('');

  /** Gespeicherte Behörde je HiOrg-Id; `null`, solange sie nicht geladen werden konnte. */
  readonly behoerden = signal<ReadonlyMap<string, string> | null>(null);
  readonly behoerdenFehler = signal('');
  readonly behoerdeFehler = signal('');
  readonly behoerdeEntwurf = signal<ReadonlyMap<string, string>>(new Map());
  readonly behoerdeFilter = signal<'alle' | 'ohne'>('alle');
  readonly pruefFilter = signal<'alle' | 'erfasst' | 'offen'>('alle');
  /** Erster Tag für Filter und Versand. */
  readonly seit = signal(heuteIso());
  readonly seitDatum = computed(() => isoZuLokalesDatum(this.seit()));
  readonly seitAnzeige = computed(() => formatiereDatum(this.seit()));
  readonly heuteDatum = isoZuLokalesDatum(heuteIso());
  readonly anzahlSeit = computed(
    () => [...(this.pruefungen.erfasst()?.values() ?? [])].filter((p) => this.istSeit(p)).length,
  );
  readonly sendet = signal(false);
  readonly nichtGespeichert = computed(() => {
    const ids = this.pruefungen.nichtGespeichert();
    return this.personen()
      .filter((person) => ids.has(person.id))
      .map((person) => `${person.vorname} ${person.nachname}`)
      .join(', ');
  });
  readonly behoerdeVorschlaege = computed(() =>
    [...new Set(this.behoerden()?.values())].sort((a, b) => a.localeCompare(b, 'de')),
  );
  /** Laufende Speichervorgänge je Person; sie laufen je Person nacheinander. */
  private readonly behoerdeLaeuft = new Map<string, Promise<boolean>>();

  readonly gruppen = computed(() => gruppenSammeln(this.personen()));
  readonly gruppenAuswahl = signal<string[]>([]);

  readonly gefiltert = computed(() => {
    const suche = this.suche().trim().toLocaleLowerCase('de');
    const auswahl = this.gruppenAuswahl();
    const behoerden = this.behoerden();
    const nurOhne = behoerden !== null && this.behoerdeFilter() === 'ohne';
    const erfasst = this.pruefungen.erfasst();
    const pruefFilter = erfasst === null ? 'alle' : this.pruefFilter();
    const personen = this.personen().filter(
      (person) =>
        passtZuGruppen(person.gruppen, auswahl) &&
        (!nurOhne || (this.hatNummer(person) && !behoerden.has(person.id))) &&
        (pruefFilter === 'alle' ||
          (this.hatNummer(person) &&
            this.istSeit(erfasst?.get(person.id)) === (pruefFilter === 'erfasst'))),
    );
    if (!suche) return personen;
    return personen.filter((person) =>
      [person.nachname, person.vorname, ...(person.fahrerlaubnis?.klassen ?? [])].some((teil) =>
        teil.toLocaleLowerCase('de').includes(suche),
      ),
    );
  });

  /** Folgt Suche und Gruppenfilter. Nur Personen mit erfasster Führerscheinnummer – sonst gäbe es fürs Dokument nichts einzutragen. */
  readonly dokumentZeilen = computed<FuehrerscheinDokumentZeile[]>(() =>
    this.gefiltert()
      .map((person): FuehrerscheinDokumentZeile | null => {
        const nummer = person.fahrerlaubnis?.fuehrerscheinnummer;
        if (!nummer) return null;
        return {
          name: `${person.nachname}, ${person.vorname}`,
          ort: this.behoerden()?.get(person.id) ?? '',
          datum: fuehrerscheindatumAnzeige(person.fahrerlaubnis?.fuehrerscheindatum),
          nummer,
        };
      })
      .filter((zeile): zeile is FuehrerscheinDokumentZeile => zeile !== null),
  );

  ngOnInit(): void {
    void this.laden();
    void this.vorlageLaden();
    void this.namen.laden();
  }

  private istSeit(pruefung: FuehrerscheinPruefung | undefined): boolean {
    return pruefung !== undefined && pruefTag(pruefung) >= this.seit();
  }

  seitAendern(datum: Date | null): void {
    if (datum) this.seit.set(lokalesDatumZuIso(datum));
  }

  hiorgPruefungenLaden(): Promise<void> {
    return this.pruefungen.hiorgLaden(this.mitNummer().map((person) => person.id));
  }

  /** Anzeige der HiOrg-Spalte; `null` heißt „von HiOrg nicht beantwortet“. */
  hiorgPruefung(person: HiorgPerson): string | null {
    const datum = this.pruefungen.inHiorg().get(person.id);
    return datum === undefined ? null : datum === null ? '–' : formatiereDatum(datum);
  }

  async listeSenden(): Promise<void> {
    if (this.sendet()) return;
    this.sendet.set(true);
    try {
      const anzahl = this.anzahlSeit();
      const bestaetigt = await this.dialog.bestaetigen(
        `${anzahl === 1 ? '1 geprüfter Führerschein' : `${anzahl} geprüfte Führerscheine`} seit ` +
          `${this.seitAnzeige()}, mit Name, Zeitpunkt und prüfender Person. Suche und Gruppen ` +
          'wirken sich nicht aus. Gesendet wird an den Empfänger aus der Systemkonfiguration.',
        'Kontrollliste senden',
        'Jetzt senden',
      );
      if (!bestaetigt) return;
      const { gesendetAn } = await this.angabenDienst.kontrolllisteSenden(this.seit());
      this.meldungen.erfolg(`Kontrollliste an ${gesendetAn} gesendet.`);
    } catch (fehler) {
      this.meldungen.fehler(versandFehlertext(fehler));
    } finally {
      this.sendet.set(false);
    }
  }

  async laden(): Promise<void> {
    if (this.laedt()) return;
    this.laedt.set(true);
    this.fehler.set('');
    try {
      if ((await this.hiorg.verbindungLaden()) === 'verbunden') {
        const [personen] = await Promise.all([this.hiorg.personalLaden(), this.behoerdenLaden()]);
        this.personen.set(personen);
        // Viele einzelne HiOrg-Abrufe: die Liste wartet nicht darauf.
        void this.hiorgPruefungenLaden();
      } else {
        this.personen.set([]);
      }
    } catch (fehler) {
      this.fehler.set(
        fehler instanceof Error ? fehler.message : 'Der HiOrg-Server ist nicht erreichbar.',
      );
    } finally {
      this.laedt.set(false);
    }
  }

  /** Ein Fehler hier sperrt nur die Behördenfelder, nicht die Liste aus HiOrg. */
  async behoerdenLaden(): Promise<void> {
    this.behoerdenFehler.set('');
    try {
      // Ein Neuladen darf keinen gerade gespeicherten Wert mit dem älteren Stand überschreiben.
      await Promise.all([...this.behoerdeLaeuft.values(), this.pruefungen.ruhe()]);
      const { behoerden, pruefungen } = await this.angabenDienst.laden();
      this.behoerden.set(behoerden);
      this.pruefungen.erfasst.set(pruefungen);
    } catch (fehler) {
      this.behoerden.set(null);
      this.pruefungen.erfasst.set(null);
      this.behoerdenFehler.set(
        fehler instanceof Error
          ? fehler.message
          : 'Die Führerscheinangaben konnten nicht geladen werden.',
      );
    }
  }

  /** Nur diese Personen stehen im Word-Dokument, nur bei ihnen wird die Behörde erfasst. */
  hatNummer(person: HiorgPerson): boolean {
    return !!person.fahrerlaubnis?.fuehrerscheinnummer;
  }

  behoerdeText(person: HiorgPerson): string {
    return this.behoerdeEntwurf().get(person.id) ?? this.behoerden()?.get(person.id) ?? '';
  }

  behoerdeGeaendert(person: HiorgPerson, text: string): void {
    this.behoerdeEntwurf.update((alt) => new Map(alt).set(person.id, text));
  }

  /** Eine erfasste oder gerade getippte Behörde wird nie durch eine gelesene ersetzt. */
  readonly behoerdeFehlt = (id: string): boolean => {
    const behoerden = this.behoerden();
    return behoerden !== null && !behoerden.has(id) && !this.behoerdeEntwurf().has(id);
  };

  /** Trägt die gelesene Behörde nur ins Feld ein; gespeichert wird nach Bestätigung. */
  behoerdeEintragen({ id, behoerde }: GeleseneBehoerde): void {
    if (!this.behoerdeFehlt(id)) return;
    this.behoerdeEntwurf.update((alt) => new Map(alt).set(id, behoerde));
  }

  readonly behoerdeOffen = (id: string): boolean => {
    const entwurf = this.behoerdeEntwurf().get(id);
    return entwurf !== undefined && bereinigt(entwurf) !== (this.behoerden()?.get(id) ?? '');
  };

  readonly behoerdenSpeichern = async (ids: readonly string[]): Promise<boolean> =>
    !(await Promise.all(ids.map((id) => this.behoerdeSpeichern(id)))).includes(false);

  behoerdenVerwerfen(ids: readonly string[]): void {
    this.behoerdeEntwurf.update((alt) => new Map([...alt].filter(([id]) => !ids.includes(id))));
  }

  /** Speichert die Eingabe, sofern sie sich geändert hat. `false`, wenn sie ungespeichert blieb. */
  behoerdeSpeichern(id: string): Promise<boolean> {
    const vorher = this.behoerdeLaeuft.get(id) ?? Promise.resolve(true);
    const lauf = vorher.then(() => this.behoerdeSchreiben(id));
    this.behoerdeLaeuft.set(id, lauf);
    void lauf.finally(() => {
      if (this.behoerdeLaeuft.get(id) === lauf) this.behoerdeLaeuft.delete(id);
    });
    return lauf;
  }

  private async behoerdeSchreiben(id: string): Promise<boolean> {
    const entwurf = this.behoerdeEntwurf().get(id);
    if (entwurf === undefined) return true;
    const behoerden = this.behoerden();
    if (!behoerden) return false;
    const neu = bereinigt(entwurf);
    if (neu !== (behoerden.get(id) ?? '')) {
      this.behoerdeFehler.set('');
      try {
        await this.angabenDienst.behoerdeSetzen(id, neu || null);
      } catch (fehler) {
        this.behoerdeFehler.set(
          'Die ausstellende Behörde wurde nicht gespeichert. ' +
            (fehler instanceof Error ? fehler.message : ''),
        );
        return false;
      }
      this.behoerden.update((alt) => {
        const stand = new Map(alt);
        if (neu) stand.set(id, neu);
        else stand.delete(id);
        return stand;
      });
    }
    // Während des Speicherns weitergetippt: die neuere Eingabe bleibt stehen.
    if (this.behoerdeEntwurf().get(id) === entwurf) {
      this.behoerdeEntwurf.update((alt) => {
        const rest = new Map(alt);
        rest.delete(id);
        return rest;
      });
    }
    return true;
  }

  async vorlageLaden(): Promise<void> {
    this.vorlageLaedt.set(true);
    try {
      this.vorlage.set(await this.vorlageDienst.metadatenLaden());
    } catch (fehler) {
      this.dokumentFehler.set(
        fehler instanceof Error
          ? fehler.message
          : 'Der Vorlagenstatus konnte nicht geladen werden.',
      );
    } finally {
      this.vorlageLaedt.set(false);
    }
  }

  fuehrerscheindatum(person: HiorgPerson): string {
    return fuehrerscheindatumAnzeige(person.fahrerlaubnis?.fuehrerscheindatum);
  }

  /** Nur zur Anzeige vor dem Export, siehe `fuehrerschein-pruefziffer.ts`. */
  pruefziffer(person: HiorgPerson): PruefzifferErgebnis {
    return fuehrerscheinnummerPruefzifferGueltig(person.fahrerlaubnis?.fuehrerscheinnummer);
  }

  async dokumentHerunterladen(): Promise<void> {
    if (this.dokumentWirdErstellt()) return;
    this.dokumentWirdErstellt.set(true);
    this.dokumentFehler.set('');
    try {
      const offen = [...this.behoerdeEntwurf().keys()];
      const gespeichert = await Promise.all(offen.map((id) => this.behoerdeSpeichern(id)));
      if (gespeichert.includes(false)) {
        throw new Error(
          'Das Dokument wurde nicht erstellt, weil eine ausstellende Behörde noch nicht gespeichert ist.',
        );
      }
      const vorlage = await this.vorlageDienst.datenLaden();
      const blob = await fuehrerscheinDokumentFuellen(vorlage, this.dokumentZeilen());
      dateiHerunterladen(
        blob,
        `fuehrerscheinliste-${heuteIso()}.docx`,
        FUEHRERSCHEIN_DOKUMENT_MEDIENTYP,
      );
    } catch (fehler) {
      this.dokumentFehler.set(
        fehler instanceof Error ? fehler.message : 'Das Dokument konnte nicht erstellt werden.',
      );
    } finally {
      this.dokumentWirdErstellt.set(false);
    }
  }
}

const VERSAND_TEXTE: Readonly<Record<string, string>> = {
  FUEHRERSCHEIN_LISTE_EMPFAENGER_FEHLT:
    'Es ist kein Empfänger hinterlegt. Bitte unter Verwaltung › Systemkonfiguration › E-Mail eintragen.',
  FUEHRERSCHEIN_LISTE_LEER: 'In diesem Zeitraum ist keine Prüfung erfasst.',
  MAIL_VERSANDWEG_NICHT_EINGERICHTET:
    'Der gewählte Versandweg ist nicht eingerichtet (Systemkonfiguration › E-Mail).',
};

function versandFehlertext(fehler: unknown): string {
  const bekannt =
    fehler instanceof WorkerFehler && fehler.diagnose ? VERSAND_TEXTE[fehler.diagnose] : undefined;
  return (
    bekannt ??
    `Die Kontrollliste wurde nicht gesendet. ${fehler instanceof Error ? fehler.message : ''}`
  );
}

function bereinigt(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}
