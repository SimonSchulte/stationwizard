import { fehlerAntwort, jsonAntwort } from './antwort';
import {
  metadatenJson,
  type DateiVorlageKonfiguration,
  type VorlageMetaZeile,
} from './datei-vorlage';
import type { VorlagenArt } from './datei-vorlage';
import { ursachenText } from './diagnose';
import { EHRUNGSANTRAG_VORLAGE } from './ehrungsantrag-vorlage';
import { FUEHRERSCHEIN_VORLAGE } from './fuehrerschein-vorlage';
import { SCHADENSMELDUNG_VORLAGE } from './schadensmeldung-vorlage';
import { LISTEN_VORLAGEN } from './teilnehmendenliste-vorlagen';

/**
 * Stand aller Dokumentvorlagen in einem Aufruf und einer Abfrage für die Seite
 * „Dokumentvorlagen“, ohne die Dateien. Ersetzt und geladen wird jede Vorlage weiter unter ihrem
 * eigenen Pfad. Die Schlüssel sind die festen `id` der Zeilen.
 */
export const VORLAGEN_UEBERSICHT_PFAD = '/api/vorlagen';

const ARTEN: readonly VorlagenArt[] = [
  FUEHRERSCHEIN_VORLAGE,
  ...LISTEN_VORLAGEN,
  EHRUNGSANTRAG_VORLAGE,
  SCHADENSMELDUNG_VORLAGE,
];

const ABFRAGE = ARTEN.map(
  (art) =>
    `SELECT id, dateiname, version, geaendert_am, geaendert_von FROM ${art.tabelle} WHERE id = ?`,
).join(' UNION ALL ');

export async function verarbeiteVorlagenUebersicht(
  anfrage: Request,
  umgebung: DateiVorlageKonfiguration,
): Promise<Response> {
  if (anfrage.method !== 'GET') {
    return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, { Allow: 'GET' });
  }
  if (!umgebung.BENUTZER_DB) {
    return fehlerAntwort(
      'VORLAGEN_NICHT_EINGERICHTET',
      'Die Ablage der Dokumentvorlagen ist am Server noch nicht eingerichtet.',
      503,
    );
  }
  try {
    const { results } = await umgebung.BENUTZER_DB.prepare(ABFRAGE)
      .bind(...ARTEN.map((art) => art.id))
      .all<VorlageMetaZeile & { id: string }>();
    const nachId = new Map(results.map((zeile) => [zeile.id, zeile]));
    return jsonAntwort({
      vorlagen: Object.fromEntries(
        ARTEN.map((art) => [art.id, metadatenJson(nachId.get(art.id) ?? null)]),
      ),
    });
  } catch (ursache) {
    console.error('VORLAGEN_DB_FEHLER', ursachenText(ursache));
    return fehlerAntwort('VORLAGEN_SPEICHER_FEHLER', 'Die Vorlagen sind nicht lesbar.', 502);
  }
}
