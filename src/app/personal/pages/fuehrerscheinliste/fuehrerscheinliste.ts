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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { GruppenFilter } from '../../../kern/hiorg/gruppen-filter/gruppen-filter';
import { gruppenSammeln, passtZuGruppen } from '../../../kern/hiorg/gruppen';
import { heuteIso } from '../../../kern/kalender/datum';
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
import { FuehrerscheinAngabenService } from '../../services/fuehrerschein-angaben.service';
import {
  FuehrerscheinVorlageService,
  type FuehrerscheinVorlageMetadaten,
} from '../../services/fuehrerschein-vorlage.service';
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
 * eigenen Datenbank (`fuehrerschein-angaben.service.ts`) und wird hier erfasst.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-fuehrerscheinliste',
  imports: [
    BehoerdeFeld,
    NummerScanner,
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
  templateUrl: './fuehrerscheinliste.html',
  styleUrl: './fuehrerscheinliste.less',
})
export class Fuehrerscheinliste implements OnInit {
  private readonly hiorg = inject(HiorgPersonalService);
  private readonly vorlageDienst = inject(FuehrerscheinVorlageService);
  private readonly angabenDienst = inject(FuehrerscheinAngabenService);

  readonly spalten = ['name', 'gruppen', 'klassen', 'beschraenkung', 'nummer', 'datum', 'behoerde'];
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
    const personen = this.personen().filter(
      (person) =>
        passtZuGruppen(person.gruppen, auswahl) &&
        (!nurOhne || (this.hatNummer(person) && !behoerden.has(person.id))),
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
  }

  async laden(): Promise<void> {
    if (this.laedt()) return;
    this.laedt.set(true);
    this.fehler.set('');
    try {
      if ((await this.hiorg.verbindungLaden()) === 'verbunden') {
        const [personen] = await Promise.all([this.hiorg.personalLaden(), this.behoerdenLaden()]);
        this.personen.set(personen);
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
      await Promise.all(this.behoerdeLaeuft.values());
      this.behoerden.set(await this.angabenDienst.laden());
    } catch (fehler) {
      this.behoerden.set(null);
      this.behoerdenFehler.set(
        fehler instanceof Error
          ? fehler.message
          : 'Die ausstellenden Behörden konnten nicht geladen werden.',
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

function bereinigt(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}
