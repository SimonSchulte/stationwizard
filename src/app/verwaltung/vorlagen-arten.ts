import type { Type } from '@angular/core';
import type { DateiVorlageDienst } from '../kern/dateien/datei-vorlage-dienst';
import { fehlendeFelder as fehlendeFelderAntrag } from '../personal/services/ehrungsantrag-pdf';
import {
  AlarmierungsnachweisVorlageService,
  EhrungsantragVorlageService,
  FuehrerscheinVorlageService,
  TeilnehmendenlisteVorlageService,
} from '../personal/services/fuehrerschein-vorlage.service';
import { listenVorlagePruefen } from '../personal/services/teilnehmendenliste-dokument';
import { fehlendeFelder as fehlendeFelderMeldung } from '../vorgaenge/services/schadensmeldung-pdf';
import { SchadensmeldungVorlageService } from '../vorgaenge/services/schadensmeldung-vorlage.service';

/** Eine hinterlegbare Dokumentvorlage; die Ablage übernimmt `dienst`, das Füllen das Fachmodul. */
export interface VorlagenArt {
  /** Schlüssel in der Antwort von `/api/vorlagen`. */
  id: string;
  titel: string;
  beschreibung: string;
  /** Seite, die das Formular füllt. */
  verwendung: { titel: string; ziel: string };
  format: 'docx' | 'pdf';
  dienst: Type<DateiVorlageDienst>;
  /** Inhaltliche Vorabprüfung vor dem Hochladen; Text bei Ablehnung, sonst `null`. */
  pruefen?: (daten: ArrayBuffer) => Promise<string | null>;
}

function pdfFelderPruefen(fehlendeFelder: (daten: ArrayBuffer) => Promise<string[]>) {
  return async (daten: ArrayBuffer): Promise<string | null> => {
    try {
      const fehlend = await fehlendeFelder(daten);
      return fehlend.length === 0
        ? null
        : `Das PDF passt nicht zum erwarteten Formular. Es fehlen ${fehlend.length} Formularfelder, unter anderem „${fehlend[0]}“.`;
    } catch (fehler) {
      return fehler instanceof Error ? fehler.message : 'Das PDF ist nicht lesbar.';
    }
  };
}

const LISTE = { titel: 'Teilnehmendenliste', ziel: '/personal/teilnehmendenliste' };

export const VORLAGEN_ARTEN: readonly VorlagenArt[] = [
  {
    id: 'fuehrerscheinliste',
    titel: 'Führerscheinliste',
    beschreibung: 'Word-Formular der Führerscheinkontrolle.',
    verwendung: { titel: 'Führerscheine', ziel: '/personal/fuehrerscheine' },
    format: 'docx',
    dienst: FuehrerscheinVorlageService,
  },
  {
    id: 'teilnehmendenliste',
    titel: 'Teilnehmendenliste',
    beschreibung: 'Word-Formular ohne Zeitspalte, Revision 3.2.',
    verwendung: LISTE,
    format: 'docx',
    dienst: TeilnehmendenlisteVorlageService,
    pruefen: (daten) => listenVorlagePruefen(daten, 'teilnehmendenliste'),
  },
  {
    id: 'alarmierungsnachweis',
    titel: 'Alarmierungsnachweis',
    beschreibung: 'Word-Formular mit Zeitspalte, Revision 3.2.',
    verwendung: LISTE,
    format: 'docx',
    dienst: AlarmierungsnachweisVorlageService,
    pruefen: (daten) => listenVorlagePruefen(daten, 'alarmierungsnachweis'),
  },
  {
    id: 'ehrungsantrag',
    titel: 'Ehrungsantrag',
    beschreibung: '„Antrag auf Verleihung einer Auszeichnung“, Revision 3.2.',
    verwendung: { titel: 'Offene Ehrungen', ziel: '/personal/offene-ehrungen' },
    format: 'pdf',
    dienst: EhrungsantragVorlageService,
    pruefen: pdfFelderPruefen(fehlendeFelderAntrag),
  },
  {
    id: 'schadensmeldung',
    titel: 'Schadensmeldung',
    beschreibung: '„Schadens- und Verlustmeldung“, Anlage 5, Stand 23.11.2023.',
    verwendung: { titel: 'Vorgänge', ziel: '/vorgaenge' },
    format: 'pdf',
    dienst: SchadensmeldungVorlageService,
    pruefen: pdfFelderPruefen(fehlendeFelderMeldung),
  },
];
