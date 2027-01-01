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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { GruppenFilter } from '../../../kern/hiorg/gruppen-filter/gruppen-filter';
import { gruppenSammeln } from '../../../kern/hiorg/gruppen';
import { HiorgPersonalService, type HiorgPerson } from '../../../kern/hiorg/hiorg-personal.service';
import { HiorgVerbinden } from '../../../kern/hiorg/hiorg-verbinden/hiorg-verbinden';
import { formatiereDatum, heuteIso } from '../../../kern/kalender/datum';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Ladefehler, Leerzustand, Meldung } from '../../../kern/zustand/zustand';
import { ListenKopfdaten } from '../../components/listen-kopfdaten/listen-kopfdaten';
import {
  TeilnehmendenAuswahl,
  type TeilnehmendenAuswahlZeile,
} from '../../components/teilnehmenden-auswahl/teilnehmenden-auswahl';
import {
  LISTEN_TITEL,
  STANDARD_GRUPPE,
  funktionAusGruppe,
  standardGruppeFinden,
  teilnehmendeAuswaehlen,
  type ListenArt,
  type ListenKopf,
} from '../../services/teilnehmendenliste';
import { TeilnehmendenlisteExport } from '../../services/teilnehmendenliste-export.service';

/**
 * Teilnehmendenliste und Alarmierungsnachweis aus dem HiOrg-Personal. Gruppen, Kopfdaten und
 * abgewählte Personen gelten nur für diesen Besuch der Seite; gespeichert wird nichts.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-teilnehmendenliste',
  imports: [
    GruppenFilter,
    HiorgVerbinden,
    Ladeanzeige,
    Ladefehler,
    Leerzustand,
    ListenKopfdaten,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatIconModule,
    Meldung,
    RouterLink,
    Seitenkopf,
    TeilnehmendenAuswahl,
  ],
  templateUrl: './teilnehmendenliste.html',
  styleUrl: './teilnehmendenliste.less',
})
export class Teilnehmendenliste implements OnInit {
  private readonly hiorg = inject(HiorgPersonalService);
  private readonly exportDienst = inject(TeilnehmendenlisteExport);

  readonly arten: readonly ListenArt[] = ['teilnehmendenliste', 'alarmierungsnachweis'];
  readonly titel = LISTEN_TITEL;
  readonly standardGruppe = STANDARD_GRUPPE;

  readonly verbindung = this.hiorg.verbindung;
  readonly laedt = signal(false);
  readonly fehler = signal('');
  readonly personen = signal<HiorgPerson[]>([]);
  readonly gruppen = computed(() => gruppenSammeln(this.personen()));
  readonly gruppenAuswahl = signal<string[]>([]);
  readonly standardFehlt = signal(false);
  private vorbelegt = false;

  readonly art = signal<ListenArt>('teilnehmendenliste');
  readonly kopf = signal<ListenKopf>({
    veranstaltung: '',
    thema: '',
    ort: '',
    datum: '',
    zeit: '',
    leitung: '',
  });
  readonly funktionEintragen = signal(false);
  readonly mitWord = signal(false);
  private readonly abgewaehlt = signal<ReadonlySet<string>>(new Set());

  /** Ob das Formular je Art hinterlegt ist; fehlt der Eintrag, ist es noch nicht bekannt. */
  private readonly vorlagen = signal<Partial<Record<ListenArt, boolean>>>({});
  readonly vorlageFehlt = computed(() => this.vorlagen()[this.art()] === false);
  readonly vorlageFehler = signal('');

  readonly exportiert = signal(false);
  readonly exportFehler = signal('');

  private readonly passende = computed(() =>
    teilnehmendeAuswaehlen(this.personen(), this.gruppenAuswahl()),
  );
  readonly aufgenommen = computed(() =>
    this.passende().filter((person) => !this.abgewaehlt().has(person.id)),
  );
  readonly vorschau = computed<TeilnehmendenAuswahlZeile[]>(() => {
    const nummern = new Map(this.aufgenommen().map((person, i) => [person.id, i + 1]));
    return this.passende().map((person) => ({
      id: person.id,
      nr: nummern.get(person.id) ?? null,
      name: person.nachname,
      vorname: person.vorname,
      gruppen: person.gruppen.join(', '),
    }));
  });
  readonly exportMoeglich = computed(
    () =>
      !this.laedt() &&
      !this.exportiert() &&
      this.vorlagen()[this.art()] === true &&
      this.aufgenommen().length > 0,
  );

  ngOnInit(): void {
    void this.laden();
    void this.vorlagePruefen();
  }

  async laden(): Promise<void> {
    if (this.laedt()) return;
    this.laedt.set(true);
    this.fehler.set('');
    try {
      if ((await this.hiorg.verbindungLaden()) === 'verbunden') {
        this.personen.set(await this.hiorg.personalLaden());
        this.gruppenVorbelegen();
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

  /** Nur beim ersten Laden; „Aktualisieren“ lässt die eigene Auswahl stehen. */
  private gruppenVorbelegen(): void {
    if (this.vorbelegt || this.personen().length === 0) return;
    this.vorbelegt = true;
    const standard = standardGruppeFinden(this.gruppen());
    this.standardFehlt.set(standard === undefined);
    if (standard !== undefined) this.gruppenAuswahl.set([standard]);
  }

  artWaehlen(art: ListenArt): void {
    this.art.set(art);
    void this.vorlagePruefen();
  }

  async vorlagePruefen(): Promise<void> {
    const art = this.art();
    this.vorlageFehler.set('');
    if (this.vorlagen()[art] !== undefined) return;
    try {
      const vorhanden = await this.exportDienst.vorlageVorhanden(art);
      this.vorlagen.update((alt) => ({ ...alt, [art]: vorhanden }));
    } catch (fehler) {
      if (this.art() !== art) return;
      this.vorlageFehler.set(
        fehler instanceof Error
          ? fehler.message
          : 'Der Vorlagenstatus konnte nicht geladen werden.',
      );
    }
  }

  umschalten(id: string): void {
    this.abgewaehlt.update((alt) => {
      const neu = new Set(alt);
      if (!neu.delete(id)) neu.add(id);
      return neu;
    });
  }

  async exportieren(): Promise<void> {
    if (!this.exportMoeglich()) return;
    this.exportiert.set(true);
    this.exportFehler.set('');
    try {
      const eingabe = this.kopf();
      const gewaehlt = this.gruppenAuswahl();
      await this.exportDienst.exportieren({
        art: this.art(),
        kopf: {
          veranstaltung: eingabe.veranstaltung.trim(),
          thema: eingabe.thema.trim(),
          ort: eingabe.ort.trim(),
          datum: eingabe.datum ? formatiereDatum(eingabe.datum) : '',
          zeit: eingabe.zeit.trim(),
          leitung: eingabe.leitung.trim(),
        },
        personen: this.aufgenommen().map((person) => ({
          name: person.nachname.trim(),
          vorname: person.vorname.trim(),
          funktion: this.funktionEintragen() ? funktionAusGruppe(person, gewaehlt) : '',
        })),
        tag: eingabe.datum || heuteIso(),
        mitWord: this.mitWord(),
      });
    } catch (fehler) {
      this.exportFehler.set(
        fehler instanceof Error ? fehler.message : 'Die Liste konnte nicht erstellt werden.',
      );
    } finally {
      this.exportiert.set(false);
    }
  }
}
