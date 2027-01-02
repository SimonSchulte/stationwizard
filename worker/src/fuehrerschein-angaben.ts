import type { Benutzer } from './anmeldung';
import { fehlerAntwort, jsonAntwort } from './antwort';
import { istObjekt, istText, leseJsonKoerper } from './json-lesen';
import { berlinerKalendertag } from './kalender';

/**
 * Zusatzangaben zum Führerschein je HiOrg-Person, die HiOrg selbst nicht liefert: die ausstellende
 * Behörde (Migration 0032) und die letzte in der App erfasste Prüfung (Migration 0034). Name,
 * Nummer und Datum des Führerscheins werden hier nie gespeichert.
 */

export const FUEHRERSCHEIN_ANGABEN_PFAD = '/api/personal/fuehrerschein-angaben';
export const BEHOERDE_MAX_LAENGE = 100;

/** Dieselbe Form, die `filterePersonal()` für HiOrg-Ids verlangt. */
const EINZEL_MUSTER = new RegExp(
  `^${FUEHRERSCHEIN_ANGABEN_PFAD}/([A-Za-z0-9_-]{1,128})(/pruefung)?$`,
);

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

interface PruefungZeile {
  geprueft_am: string | null;
  geprueft_von: string | null;
}

async function auflisten(db: D1Database): Promise<Response> {
  const { results } = await db
    .prepare(
      `SELECT hiorg_id, ausstellungsbehoerde, geprueft_am, geprueft_von FROM fuehrerschein_angaben
       WHERE ausstellungsbehoerde IS NOT NULL OR geprueft_am IS NOT NULL`,
    )
    .all<{ hiorg_id: string; ausstellungsbehoerde: string | null } & PruefungZeile>();
  return jsonAntwort({
    angaben: results.map((zeile) => ({
      hiorgId: zeile.hiorg_id,
      ausstellungsbehoerde: zeile.ausstellungsbehoerde,
      geprueftAm: zeile.geprueft_am,
      geprueftVon: zeile.geprueft_von,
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
    await db
      .prepare(
        `UPDATE fuehrerschein_angaben
         SET ausstellungsbehoerde = NULL, geaendert_am = ?, geaendert_von = ? WHERE hiorg_id = ?`,
      )
      .bind(new Date().toISOString(), identitaet.email, hiorgId)
      .run();
    await leereZeileEntfernen(db, hiorgId);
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

/** Ohne Behörde und ohne Prüfung trägt die Zeile nichts mehr. */
async function leereZeileEntfernen(db: D1Database, hiorgId: string): Promise<void> {
  await db
    .prepare(
      `DELETE FROM fuehrerschein_angaben
       WHERE hiorg_id = ? AND ausstellungsbehoerde IS NULL AND geprueft_am IS NULL`,
    )
    .bind(hiorgId)
    .run();
}

function lesePruefung(db: D1Database, hiorgId: string): Promise<PruefungZeile | null> {
  return db
    .prepare('SELECT geprueft_am, geprueft_von FROM fuehrerschein_angaben WHERE hiorg_id = ?')
    .bind(hiorgId)
    .first<PruefungZeile>();
}

const istHeute = (zeitpunkt: string, jetzt: Date): boolean =>
  berlinerKalendertag(new Date(zeitpunkt)) === berlinerKalendertag(jetzt);

/**
 * Erfasst die Prüfung mit der Zeit des Servers und der geprüften Identität. Ein zweiter Scan am
 * selben Berliner Kalendertag schreibt nichts: es gilt die erste Erfassung.
 */
async function pruefungErfassen(
  db: D1Database,
  hiorgId: string,
  identitaet: Benutzer,
): Promise<Response> {
  const jetzt = new Date();
  const bisher = await lesePruefung(db, hiorgId);
  if (!bisher?.geprueft_am || !istHeute(bisher.geprueft_am, jetzt)) {
    const am = jetzt.toISOString();
    // Die Bedingung auf den gelesenen Stand lässt von zwei gleichzeitigen Scans nur einen zählen.
    await db
      .prepare(
        `INSERT INTO fuehrerschein_angaben
           (hiorg_id, geprueft_am, geprueft_von, geaendert_am, geaendert_von)
         VALUES (?1, ?2, ?3, ?2, ?3)
         ON CONFLICT (hiorg_id) DO UPDATE SET
           vorher_geprueft_am = geprueft_am,
           vorher_geprueft_von = geprueft_von,
           geprueft_am = excluded.geprueft_am,
           geprueft_von = excluded.geprueft_von,
           geaendert_am = excluded.geaendert_am,
           geaendert_von = excluded.geaendert_von
         WHERE geprueft_am IS ?4`,
      )
      .bind(hiorgId, am, identitaet.email, bisher?.geprueft_am ?? null)
      .run();
  }
  return pruefungAntwort(db, hiorgId);
}

/** Nimmt nur eine heute erfasste Prüfung zurück; danach gilt wieder die vorherige. */
async function pruefungZuruecknehmen(
  db: D1Database,
  hiorgId: string,
  identitaet: Benutzer,
): Promise<Response> {
  const jetzt = new Date();
  const bisher = await lesePruefung(db, hiorgId);
  if (!bisher?.geprueft_am || !istHeute(bisher.geprueft_am, jetzt)) {
    return fehlerAntwort(
      'FUEHRERSCHEIN_PRUEFUNG_NICHT_VON_HEUTE',
      'Nur eine heute erfasste Prüfung lässt sich zurücknehmen.',
      409,
    );
  }
  await db
    .prepare(
      `UPDATE fuehrerschein_angaben SET
         geprueft_am = vorher_geprueft_am, geprueft_von = vorher_geprueft_von,
         vorher_geprueft_am = NULL, vorher_geprueft_von = NULL,
         geaendert_am = ?, geaendert_von = ?
       WHERE hiorg_id = ? AND geprueft_am = ?`,
    )
    .bind(jetzt.toISOString(), identitaet.email, hiorgId, bisher.geprueft_am)
    .run();
  const antwort = await pruefungAntwort(db, hiorgId);
  await leereZeileEntfernen(db, hiorgId);
  return antwort;
}

async function pruefungAntwort(db: D1Database, hiorgId: string): Promise<Response> {
  const stand = await lesePruefung(db, hiorgId);
  return jsonAntwort({
    hiorgId,
    geprueftAm: stand?.geprueft_am ?? null,
    geprueftVon: stand?.geprueft_von ?? null,
  });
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
  const treffer = EINZEL_MUSTER.exec(url.pathname);
  const hiorgId = treffer?.[1];
  const pruefung = treffer?.[2] !== undefined;
  if (url.search || (!hiorgId && url.pathname !== FUEHRERSCHEIN_ANGABEN_PFAD)) {
    return fehlerAntwort(
      'FUEHRERSCHEIN_ANGABEN_PFAD_UNGUELTIG',
      'API-Endpunkt nicht gefunden.',
      404,
    );
  }
  const erlaubt = pruefung ? 'PUT, DELETE' : hiorgId ? 'PUT' : 'GET';
  if (!erlaubt.split(', ').includes(anfrage.method)) {
    return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, {
      Allow: erlaubt,
    });
  }
  try {
    if (!hiorgId) return await auflisten(db);
    if (!pruefung) return await setzen(anfrage, db, hiorgId, identitaet);
    return anfrage.method === 'PUT'
      ? await pruefungErfassen(db, hiorgId, identitaet)
      : await pruefungZuruecknehmen(db, hiorgId, identitaet);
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
