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
    beschreibung:
      'Gefüllt werden Name, ausstellende Behörde, Führerscheindatum und -nummer. Fahrgastbeförderung, Prüfung und Unterschrift bleiben für die Eintragung von Hand.',
    verwendung: { titel: 'Führerscheine', ziel: '/personal/fuehrerscheine' },
    format: 'docx',
    dienst: FuehrerscheinVorlageService,
  },
  {
    id: 'teilnehmendenliste',
    titel: 'Teilnehmendenliste',
    beschreibung:
      'Das Formular ohne Zeitspalte. Das PDF übernimmt Titel, Freigabe und Revision aus dieser Datei, sein Aussehen entspricht der Revision 3.2.',
    verwendung: LISTE,
    format: 'docx',
    dienst: TeilnehmendenlisteVorlageService,
    pruefen: (daten) => listenVorlagePruefen(daten, 'teilnehmendenliste'),
  },
  {
    id: 'alarmierungsnachweis',
    titel: 'Alarmierungsnachweis',
    beschreibung:
      'Das Formular mit Zeitspalte, etwa „Eintreffzeit“. Das PDF übernimmt Titel, Überschrift der Zeitspalte, Freigabe und Revision aus dieser Datei.',
    verwendung: LISTE,
    format: 'docx',
    dienst: AlarmierungsnachweisVorlageService,
    pruefen: (daten) => listenVorlagePruefen(daten, 'alarmierungsnachweis'),
  },
  {
    id: 'ehrungsantrag',
    titel: 'Ehrungsantrag',
    beschreibung:
      '„Antrag auf Verleihung einer Auszeichnung“ mit den Formularfeldern der Revision 3.2. Datum der Verleihung und Unterschriften bleiben für die Eintragung von Hand.',
    verwendung: { titel: 'Offene Ehrungen', ziel: '/personal/offene-ehrungen' },
    format: 'pdf',
    dienst: EhrungsantragVorlageService,
    pruefen: pdfFelderPruefen(fehlendeFelderAntrag),
  },
  {
    id: 'schadensmeldung',
    titel: 'Schadensmeldung',
    beschreibung:
      '„Schadens- und Verlustmeldung“ (Anlage 5) mit den Formularfeldern des Stands 23.11.2023. Gefüllt werden die Angaben der Meldung samt Unterschriften.',
    verwendung: { titel: 'Vorgänge', ziel: '/vorgaenge' },
    format: 'pdf',
    dienst: SchadensmeldungVorlageService,
    pruefen: pdfFelderPruefen(fehlendeFelderMeldung),
  },
];
