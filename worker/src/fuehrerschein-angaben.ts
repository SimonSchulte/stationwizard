import type { Benutzer } from './anmeldung';
import { fehlerAntwort, jsonAntwort } from './antwort';
import { istObjekt, istText, leseJsonKoerper } from './json-lesen';

/**
 * Zusatzangaben zum Führerschein je HiOrg-Person, die HiOrg selbst nicht liefert – derzeit nur die
 * ausstellende Behörde (Migration 0032). Name, Nummer und Datum werden hier nie gespeichert.
 */

export const FUEHRERSCHEIN_ANGABEN_PFAD = '/api/personal/fuehrerschein-angaben';
export const BEHOERDE_MAX_LAENGE = 100;

/** Dieselbe Form, die `filterePersonal()` für HiOrg-Ids verlangt. */
const EINZEL_MUSTER = new RegExp(`^${FUEHRERSCHEIN_ANGABEN_PFAD}/([A-Za-z0-9_-]{1,128})$`);

export interface FuehrerscheinAngabenKonfiguration {
  BENUTZER_DB?: D1Database;
}

/** `null` löscht die Angabe; `undefined` heißt ungültig. */
export function pruefeBehoerde(wert: unknown): string | null | undefined {
  if (wert === null) return null;
  if (!istText(wert)) return undefined;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(wert)) return undefined;
  const text = wert.trim().replace(/\s+/g, ' ');
  return text.length === 0 || [...text].length > BEHOERDE_MAX_LAENGE ? undefined : text;
}

async function auflisten(db: D1Database): Promise<Response> {
  const { results } = await db
    .prepare(
      'SELECT hiorg_id, ausstellungsbehoerde FROM fuehrerschein_angaben WHERE ausstellungsbehoerde IS NOT NULL',
    )
    .all<{ hiorg_id: string; ausstellungsbehoerde: string }>();
  return jsonAntwort({
    angaben: results.map((zeile) => ({
      hiorgId: zeile.hiorg_id,
      ausstellungsbehoerde: zeile.ausstellungsbehoerde,
    })),
  });
}

async function setzen(
  anfrage: Request,
  db: D1Database,
  hiorgId: string,
  identitaet: Benutzer,
): Promise<Response> {
  const koerper = await leseJsonKoerper(anfrage, 1024, {
    inhaltstyp: 'FUEHRERSCHEIN_ANGABEN_INHALTSTYP_UNGUELTIG',
    zuGross: 'FUEHRERSCHEIN_ANGABEN_DATEI_ZU_GROSS',
    unlesbar: 'FUEHRERSCHEIN_ANGABEN_DATEI_UNLESBAR',
  });
  if (koerper instanceof Response) return koerper;
  const inhalt = koerper.inhalt;
  const behoerde =
    istObjekt(inhalt) && Object.keys(inhalt).join() === 'ausstellungsbehoerde'
      ? pruefeBehoerde(inhalt['ausstellungsbehoerde'])
      : undefined;
  if (behoerde === undefined) {
    return fehlerAntwort('FUEHRERSCHEIN_ANGABEN_UNGUELTIG', 'Ungültige Angaben.', 400);
  }
  if (behoerde === null) {
    // Einzige Angabe der Zeile. Kommt eine weitere Spalte dazu, hier nur noch das Feld leeren.
    await db.prepare('DELETE FROM fuehrerschein_angaben WHERE hiorg_id = ?').bind(hiorgId).run();
  } else {
    await db
      .prepare(
        `INSERT INTO fuehrerschein_angaben (hiorg_id, ausstellungsbehoerde, geaendert_am, geaendert_von)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (hiorg_id) DO UPDATE SET
           ausstellungsbehoerde = excluded.ausstellungsbehoerde,
           geaendert_am = excluded.geaendert_am,
           geaendert_von = excluded.geaendert_von`,
      )
      .bind(hiorgId, behoerde, new Date().toISOString(), identitaet.email)
      .run();
  }
  return jsonAntwort({ hiorgId, ausstellungsbehoerde: behoerde });
}

export async function verarbeiteFuehrerscheinAngaben(
  anfrage: Request,
  umgebung: FuehrerscheinAngabenKonfiguration,
  identitaet: Benutzer,
): Promise<Response> {
  const db = umgebung.BENUTZER_DB;
  if (!db) {
    return fehlerAntwort(
      'FUEHRERSCHEIN_ANGABEN_KONFIGURATION_FEHLT',
      'Die Führerscheinangaben sind noch nicht eingerichtet.',
      503,
    );
  }
  const url = new URL(anfrage.url);
  const hiorgId = EINZEL_MUSTER.exec(url.pathname)?.[1];
  if (url.search || (!hiorgId && url.pathname !== FUEHRERSCHEIN_ANGABEN_PFAD)) {
    return fehlerAntwort(
      'FUEHRERSCHEIN_ANGABEN_PFAD_UNGUELTIG',
      'API-Endpunkt nicht gefunden.',
      404,
    );
  }
  const erlaubt = hiorgId ? 'PUT' : 'GET';
  if (anfrage.method !== erlaubt) {
    return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, {
      Allow: erlaubt,
    });
  }
  try {
    return hiorgId ? await setzen(anfrage, db, hiorgId, identitaet) : await auflisten(db);
  } catch (ursache) {
    console.error(
      'FUEHRERSCHEIN_ANGABEN_DB_FEHLER',
      ursache instanceof Error ? ursache.message : ursache,
    );
    return fehlerAntwort(
      'FUEHRERSCHEIN_ANGABEN_DB_FEHLER',
      'Die Führerscheinangaben konnten nicht verarbeitet werden.',
      502,
    );
  }
}
