import { DatePipe } from '@angular/common';
import { AnzeigenamePipe } from '../../../kern/text/anzeigename-pipe';
import { ChangeDetectionStrategy, Component, OnInit, Type, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute } from '@angular/router';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { dateiHerunterladen } from '../../../kern/storage/datei-storage';
import { listenVorlagePruefen } from '../../services/teilnehmendenliste-dokument';
import type { ListenArt } from '../../services/teilnehmendenliste';
import { fehlendeFelder } from '../../services/ehrungsantrag-pdf';
import { fehlendeFelder as fehlendeFelderSchadensmeldung } from '../../../vorgaenge/services/schadensmeldung-pdf';
import { SchadensmeldungVorlageService } from '../../../vorgaenge/services/schadensmeldung-vorlage.service';
import {
  AlarmierungsnachweisVorlageService,
  EhrungsantragVorlageService,
  FuehrerscheinVorlageService,
  TeilnehmendenlisteVorlageService,
  type DateiVorlageDienst,
  type DateiVorlageMetadaten,
} from '../../services/fuehrerschein-vorlage.service';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Leerzustand, Meldung } from '../../../kern/zustand/zustand';

export type VorlagenSeite = 'fuehrerschein' | 'ehrungsantrag' | 'schadensmeldung' | ListenArt;

interface SeitenArt {
  titel: string;
  beschreibung: string;
  endung: RegExp;
  endungText: string;
  accept: string;
  standardDateiname: string;
  ersetzenFolge: string;
  /** Inhaltliche Vorabprüfung vor dem Hochladen; Text bei Ablehnung, sonst `null`. */
  pruefen?: (datei: File) => Promise<string | null>;
}

const ARTEN: Readonly<Record<VorlagenSeite, SeitenArt>> = {
  fuehrerschein: {
    titel: 'Führerschein-Vorlage',
    beschreibung:
      'Die Word-Vorlage, die die Führerscheinliste beim Herunterladen füllt (Name, ausstellende Behörde, Führerscheindatum und -nummer je Person). Die übrigen Spalten der Vorlage – Fahrgastbeförderung, Prüfung und Unterschrift – bleiben für die Eintragung von Hand.',
    endung: /\.docx$/i,
    endungText: '.docx',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    standardDateiname: 'fuehrerschein-vorlage.docx',
    ersetzenFolge: 'Bereits heruntergeladene Führerscheinlisten bleiben davon unberührt.',
  },
  ehrungsantrag: {
    titel: 'Ehrungsantrag-Vorlage',
    beschreibung:
      'Das PDF-Formular „Antrag auf Verleihung einer Auszeichnung“, das „Offene Ehrungen“ je Antrag füllt: Name, Landes- und Regionalverband, Mitglied seit, Tätigkeit, Dienststunden, bereits verliehene Auszeichnungen, die beantragte Auszeichnung und die Begründung. Straße, Wohnort, Geburtsdatum, Datum der Verleihung und Unterschriften bleiben für die Eintragung von Hand. Die Formularfelder müssen denen der Revision 3.2 entsprechen.',
    endung: /\.pdf$/i,
    endungText: '.pdf',
    accept: '.pdf,application/pdf',
    standardDateiname: 'ehrungsantrag-vorlage.pdf',
    ersetzenFolge: 'Bereits heruntergeladene Anträge bleiben davon unberührt.',
    pruefen: async (datei) => {
      try {
        const fehlend = await fehlendeFelder(await datei.arrayBuffer());
        return fehlend.length === 0
          ? null
          : `Das PDF passt nicht zum erwarteten Formular. Es fehlen ${fehlend.length} Formularfelder, unter anderem „${fehlend[0]}“.`;
      } catch (fehler) {
        return fehler instanceof Error ? fehler.message : 'Das PDF ist nicht lesbar.';
      }
    },
  },
  schadensmeldung: {
    titel: 'Schadensmeldung-Vorlage',
    beschreibung:
      'Das PDF-Formular „Schadens- und Verlustmeldung“ (Anlage 5, Stand 23.11.2023), das die Meldung eines Vorgangs beim Drucken und Einreichen füllt: Angaben, Namen und Daten der Unterschriften und die Unterschriften selbst. Die Formularfelder müssen denen dieses Stands entsprechen.',
    endung: /\.pdf$/i,
    endungText: '.pdf',
    accept: '.pdf,application/pdf',
    standardDateiname: 'schadensmeldung-vorlage.pdf',
    ersetzenFolge: 'Bereits gesendete und heruntergeladene Meldungen bleiben davon unberührt.',
    pruefen: async (datei) => {
      try {
        const fehlend = await fehlendeFelderSchadensmeldung(await datei.arrayBuffer());
        return fehlend.length === 0
          ? null
          : `Das PDF passt nicht zum erwarteten Formular. Es fehlen ${fehlend.length} Formularfelder, unter anderem „${fehlend[0]}“.`;
      } catch (fehler) {
        return fehler instanceof Error ? fehler.message : 'Das PDF ist nicht lesbar.';
      }
    },
  },
  teilnehmendenliste: {
    titel: 'Teilnehmendenliste-Vorlage',
    beschreibung:
      'Das Word-Formular „Teilnehmendenliste“ ohne Zeitspalte. Gefüllt werden Kopfblock, Nr., Name, Vorname und auf Wunsch die Funktion. Das PDF übernimmt Freigabe, Geltungsbereich und Revision aus dieser Datei, sein Aussehen entspricht der Revision 3.2.',
    endung: /\.docx$/i,
    endungText: '.docx',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    standardDateiname: 'teilnehmendenliste-vorlage.docx',
    ersetzenFolge: 'Bereits heruntergeladene Listen bleiben davon unberührt.',
    pruefen: async (datei) => listenVorlagePruefen(await datei.arrayBuffer(), 'teilnehmendenliste'),
  },
  alarmierungsnachweis: {
    titel: 'Alarmierungsnachweis-Vorlage',
    beschreibung:
      'Das Word-Formular „Teilnehmendenliste“ mit der Spalte „Eintreffzeit“. Gefüllt werden Kopfblock, Nr., Name, Vorname und auf Wunsch die Funktion. Das PDF übernimmt Freigabe, Geltungsbereich und Revision aus dieser Datei, sein Aussehen entspricht der Revision 3.2.',
    endung: /\.docx$/i,
    endungText: '.docx',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    standardDateiname: 'alarmierungsnachweis-vorlage.docx',
    ersetzenFolge: 'Bereits heruntergeladene Listen bleiben davon unberührt.',
    pruefen: async (datei) =>
      listenVorlagePruefen(await datei.arrayBuffer(), 'alarmierungsnachweis'),
  },
};

const VORLAGEN_DIENSTE: Readonly<Record<VorlagenSeite, Type<DateiVorlageDienst>>> = {
  fuehrerschein: FuehrerscheinVorlageService,
  ehrungsantrag: EhrungsantragVorlageService,
  schadensmeldung: SchadensmeldungVorlageService,
  teilnehmendenliste: TeilnehmendenlisteVorlageService,
  alarmierungsnachweis: AlarmierungsnachweisVorlageService,
};

function leseSeite(wert: unknown): VorlagenSeite {
  return typeof wert === 'string' && Object.hasOwn(ARTEN, wert)
    ? (wert as VorlagenSeite)
    : 'fuehrerschein';
}

/**
 * Verwaltungsseite zum Hinterlegen/Ersetzen einer Dokumentvorlage: die Word-Vorlage der
 * Führerscheinliste (Standard) oder, über `data: { vorlage: … }` an der Route, eines der
 * übrigen Formulare aus `ARTEN`. Nur Ablage – das Füllen selbst passiert beim Download.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-fuehrerschein-vorlage-verwaltung',
  imports: [
    DatePipe,
    AnzeigenamePipe,
    Leerzustand,
    Meldung,
    Ladeanzeige,
    Seitenkopf,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './fuehrerschein-vorlage-verwaltung.html',
  styleUrl: './fuehrerschein-vorlage-verwaltung.less',
})
export class FuehrerscheinVorlageVerwaltung implements OnInit {
  private readonly seite: VorlagenSeite = leseSeite(
    inject(ActivatedRoute, { optional: true })?.snapshot.data['vorlage'],
  );
  readonly art = ARTEN[this.seite];
  private readonly vorlageDienst: DateiVorlageDienst = inject(VORLAGEN_DIENSTE[this.seite]);
  private readonly dialogDienst = inject(DialogDienst);

  readonly vorlage = signal<DateiVorlageMetadaten | null>(null);
  readonly laedt = signal(false);
  readonly fehler = signal('');

  readonly gewaehlteDatei = signal<File | null>(null);
  readonly hochladeFehler = signal('');
  readonly ladeVorgang = signal(false);
  readonly erfolg = signal('');

  readonly herunterladeVorgang = signal(false);
  readonly herunterladenFehler = signal('');

  ngOnInit(): void {
    void this.laden();
  }

  async laden(): Promise<void> {
    this.laedt.set(true);
    this.fehler.set('');
    try {
      this.vorlage.set(await this.vorlageDienst.metadatenLaden());
    } catch (fehler) {
      this.fehler.set(
        fehler instanceof Error
          ? fehler.message
          : 'Der Vorlagenstatus konnte nicht geladen werden.',
      );
    } finally {
      this.laedt.set(false);
    }
  }

  dateiGewaehlt(ereignis: Event): void {
    const eingabe = ereignis.target as HTMLInputElement;
    const datei = eingabe.files?.[0];
    this.hochladeFehler.set('');
    this.erfolg.set('');
    if (datei && !this.art.endung.test(datei.name)) {
      this.hochladeFehler.set(`Nur ${this.art.endungText}-Dateien werden angenommen.`);
      this.gewaehlteDatei.set(null);
    } else {
      this.gewaehlteDatei.set(datei ?? null);
    }
    // Zurücksetzen, damit dieselbe Datei nach einer Korrektur erneut wählbar ist.
    eingabe.value = '';
  }

  async hochladen(): Promise<void> {
    const datei = this.gewaehlteDatei();
    if (!datei || this.ladeVorgang()) return;
    if (this.art.pruefen) {
      const problem = await this.art.pruefen(datei);
      if (problem) {
        this.hochladeFehler.set(problem);
        return;
      }
    }
    const bestehend = this.vorlage();
    if (bestehend?.vorhanden) {
      const bestaetigt = await this.dialogDienst.bestaetigen(
        `Die bestehende Vorlage „${bestehend.dateiname}" wird durch „${datei.name}" ersetzt. ${this.art.ersetzenFolge}`,
        'Vorlage ersetzen',
        'Ersetzen',
      );
      if (!bestaetigt) return;
    }
    this.ladeVorgang.set(true);
    this.hochladeFehler.set('');
    try {
      this.vorlage.set(await this.vorlageDienst.hochladen(datei));
      this.gewaehlteDatei.set(null);
      this.erfolg.set('Die Vorlage wurde gespeichert.');
    } catch (fehler) {
      this.hochladeFehler.set(
        fehler instanceof Error ? fehler.message : 'Die Vorlage konnte nicht gespeichert werden.',
      );
    } finally {
      this.ladeVorgang.set(false);
    }
  }

  async herunterladen(): Promise<void> {
    if (this.herunterladeVorgang()) return;
    this.herunterladeVorgang.set(true);
    this.herunterladenFehler.set('');
    try {
      const daten = await this.vorlageDienst.datenLaden();
      dateiHerunterladen(
        daten,
        this.vorlage()?.dateiname ?? this.art.standardDateiname,
        this.vorlageDienst.medientyp,
      );
    } catch (fehler) {
      this.herunterladenFehler.set(
        fehler instanceof Error
          ? fehler.message
          : 'Die Vorlage konnte nicht heruntergeladen werden.',
      );
    } finally {
      this.herunterladeVorgang.set(false);
    }
  }
}
