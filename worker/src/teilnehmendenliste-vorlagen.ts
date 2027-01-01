import type { Benutzer } from './anmeldung';
import { istZip } from './binaer-lesen';
import {
  verarbeiteDateiVorlage,
  type DateiVorlageKonfiguration,
  type VorlagenArt,
} from './datei-vorlage';

/**
 * Die beiden Word-Formulare der Seite „Teilnehmendenliste“: die Teilnehmendenliste und dasselbe
 * Formular mit Uhrzeit (Alarmierungsnachweis). Beide liegen in einer Tabelle mit je einer festen
 * `id` (Migration 0033); gefüllt werden sie im Browser
 * (`personal/services/teilnehmendenliste-dokument.ts`).
 */
function wordFormular(id: string, code: string, bezeichnung: string): VorlagenArt {
  const pfad = `/api/personal/${id}-vorlage`;
  return {
    tabelle: 'teilnehmendenliste_vorlagen',
    id,
    pfad,
    dateiPfad: `${pfad}/datei`,
    inhaltstyp: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dateinameMuster: /^[^\\/"\x00-\x1f]{1,200}\.docx$/i,
    pruefeInhalt: istZip,
    code,
    bezeichnung,
  };
}

export const LISTEN_VORLAGEN: readonly VorlagenArt[] = [
  wordFormular(
    'teilnehmendenliste',
    'TEILNEHMENDENLISTE_VORLAGE',
    'Vorlage der Teilnehmendenliste',
  ),
  wordFormular(
    'alarmierungsnachweis',
    'ALARMIERUNGSNACHWEIS_VORLAGE',
    'Vorlage des Alarmierungsnachweises',
  ),
];

/** Das Formular zu einem festen Pfad, sonst `undefined`. */
export function teilnehmendenlisteVorlage(pfad: string): VorlagenArt | undefined {
  return LISTEN_VORLAGEN.find((art) => art.pfad === pfad || art.dateiPfad === pfad);
}

export function verarbeiteTeilnehmendenlisteVorlage(
  art: VorlagenArt,
  anfrage: Request,
  umgebung: DateiVorlageKonfiguration,
  identitaet: Benutzer,
): Promise<Response> {
  return verarbeiteDateiVorlage(art, anfrage, umgebung, identitaet);
}
