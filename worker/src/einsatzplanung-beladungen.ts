import { type Benutzer } from './anmeldung';
import { fehlerAntwort, jsonAntwort } from './antwort';
import {
  BELADUNG_KOERPER_GRENZE,
  MAX_BELADUNGEN,
  pruefeBeladung,
  zaehleBeladung,
  type BeladungEingabe,
  type BeladungInhalt,
  leseBeladungInhalt,
} from './einsatzplanung-beladung-pruefung';
import { aufbauVerweistAuf, aufbauHerkunftVerweistAuf } from './einsatzplanung-aufbau-verweise';
import { pruefeBeladungVerweise } from './einsatzplanung-beladung-verweise';
import {
  bereitsVorhanden,
  erwarteteVersion,
  lesePruefeKoerper,
  pruefeAnlegenVorbedingung,
  ungueltig,
  versionskonflikt,
} from './einsatzplanung-gemeinsam';
import {
  namenVergleich,
  stammdatenGrenze,
  stammdatenInNutzung,
  stammdatenNameVergeben,
} from './einsatzplanung-stammdaten';
import { starkesEtag } from './etag';

/**
 * Beladungen (Konzept `docs/konzept-beladung.md`): alle Beladungen samt Inhalt und Fahrzeugzuordnung
 * kommen in einem Aufruf; Version je Zeile, Anlage mit `If-None-Match: *`, Änderung und Löschen mit
 * `If-Match`. Die Zuordnung zu Fahrzeugen wird mit der Beladung in einer `db.batch()` geschrieben.
 */

interface BeladungsZeile {
  id: string;
  titel: string;
  inhalt: string;
  wagen: number;
  kisten: number;
  version: number;
  geaendert_am: string;
  geaendert_von: string;
}

interface Zuordnung {
  fahrzeug_id: string;
  beladung_id: string;
}

function beladungJson(
  kopf: Pick<
    BeladungsZeile,
    'id' | 'titel' | 'wagen' | 'kisten' | 'version' | 'geaendert_am' | 'geaendert_von'
  >,
  inhalt: BeladungInhalt,
  fahrzeugIds: string[],
) {
  return {
    id: kopf.id,
    titel: kopf.titel,
    inhalt,
    fahrzeugIds,
    wagen: kopf.wagen,
    kisten: kopf.kisten,
    version: kopf.version,
    geaendertAm: kopf.geaendert_am,
    geaendertVon: kopf.geaendert_von,
  };
}

function nichtGefunden(): Response {
  return fehlerAntwort('EINSATZPLANUNG_BELADUNG_NICHT_GEFUNDEN', 'Beladung nicht gefunden.', 404);
}

function fahrzeugVergeben(): Response {
  return fehlerAntwort(
    'EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN',
    'Ein Fahrzeug gehört schon zu einer anderen Beladung.',
    409,
  );
}

function istTitelKollision(ursache: unknown): boolean {
  return (
    ursache instanceof Error &&
    ursache.message.includes('UNIQUE') &&
    ursache.message.includes('titel_vergleich')
  );
}

function istFahrzeugKollision(ursache: unknown): boolean {
  return (
    ursache instanceof Error &&
    ursache.message.includes('UNIQUE') &&
    ursache.message.includes('beladung_fahrzeuge')
  );
}

function istKennungsKollision(ursache: unknown): boolean {
  return (
    ursache instanceof Error &&
    ursache.message.includes('UNIQUE') &&
    ursache.message.includes('beladungen.id')
  );
}

function gruppiere(zuordnungen: Zuordnung[]): Map<string, string[]> {
  const nachBeladung = new Map<string, string[]>();
  for (const z of zuordnungen) {
    nachBeladung.set(z.beladung_id, [...(nachBeladung.get(z.beladung_id) ?? []), z.fahrzeug_id]);
  }
  for (const ids of nachBeladung.values()) ids.sort();
  return nachBeladung;
}

export async function listeBeladungen(db: D1Database): Promise<Response> {
  const zeilen = await db
    .prepare(
      `SELECT id, titel, inhalt, wagen, kisten, version, geaendert_am, geaendert_von
       FROM beladungen ORDER BY titel`,
    )
    .all<BeladungsZeile>();
  const zuordnungen = await db
    .prepare('SELECT fahrzeug_id, beladung_id FROM beladung_fahrzeuge')
    .all<Zuordnung>();
  const nachBeladung = gruppiere(zuordnungen.results);
  return jsonAntwort({
    beladungen: zeilen.results.map((zeile) =>
      // In der Spalte liegt bereits geprüftes JSON aus einem früheren Schreibvorgang.
      beladungJson(zeile, leseBeladungInhalt(zeile.inhalt), nachBeladung.get(zeile.id) ?? []),
    ),
  });
}

export async function leseBeladung(db: D1Database, id: string): Promise<Response> {
  const zeile = await db
    .prepare(
      `SELECT id, titel, inhalt, wagen, kisten, version, geaendert_am, geaendert_von
       FROM beladungen WHERE id = ?`,
    )
    .bind(id)
    .first<BeladungsZeile>();
  if (!zeile) return nichtGefunden();
  const zuordnungen = await db
    .prepare('SELECT fahrzeug_id, beladung_id FROM beladung_fahrzeuge WHERE beladung_id = ?')
    .bind(id)
    .all<Zuordnung>();
  return jsonAntwort(
    beladungJson(
      zeile,
      leseBeladungInhalt(zeile.inhalt),
      (gruppiere(zuordnungen.results).get(id) ?? []).slice(),
    ),
    200,
    { ETag: starkesEtag(zeile.version) },
  );
}

/** Gehört eines der Fahrzeuge schon zu einer anderen Beladung? Die Vorabprüfung, der Schlüssel entscheidet. */
async function fahrzeugeAnderswo(
  db: D1Database,
  fahrzeugIds: string[],
  eigene: string,
): Promise<boolean> {
  if (fahrzeugIds.length === 0) return false;
  const treffer = await db
    .prepare(
      `SELECT fahrzeug_id FROM beladung_fahrzeuge
       WHERE beladung_id <> ? AND fahrzeug_id IN (${fahrzeugIds.map(() => '?').join(', ')})`,
    )
    .bind(eigene, ...fahrzeugIds)
    .all<{ fahrzeug_id: string }>();
  return treffer.results.length > 0;
}

async function pruefeEingabe(
  anfrage: Request,
  db: D1Database,
  ausser: string,
): Promise<BeladungEingabe | Response> {
  const koerper = await lesePruefeKoerper(anfrage, BELADUNG_KOERPER_GRENZE);
  if (koerper instanceof Response) return koerper;
  const eingabe = pruefeBeladung(koerper.inhalt);
  if (!eingabe) return ungueltig('Ungültige Beladung.');
  const verweise = await pruefeBeladungVerweise(db, eingabe.inhalt);
  if (verweise) return verweise;
  if (await fahrzeugeAnderswo(db, eingabe.fahrzeugIds, ausser)) return fahrzeugVergeben();
  return eingabe;
}

export async function legeBeladungAn(
  anfrage: Request,
  db: D1Database,
  identitaet: Benutzer,
): Promise<Response> {
  const vorbedingung = pruefeAnlegenVorbedingung(anfrage);
  if (vorbedingung) return vorbedingung;
  const koerper = await lesePruefeKoerper(anfrage, BELADUNG_KOERPER_GRENZE);
  if (koerper instanceof Response) return koerper;
  const eingabe = pruefeBeladung(koerper.inhalt);
  if (!eingabe) return ungueltig('Ungültige Beladung.');
  const verweise = await pruefeBeladungVerweise(db, eingabe.inhalt);
  if (verweise) return verweise;
  if (await fahrzeugeAnderswo(db, eingabe.fahrzeugIds, eingabe.id)) return fahrzeugVergeben();
  const bestand = await db.prepare('SELECT COUNT(*) AS n FROM beladungen').first<{ n: number }>();
  if ((bestand?.n ?? 0) >= MAX_BELADUNGEN) {
    return stammdatenGrenze(`Es sind höchstens ${MAX_BELADUNGEN} Beladungen möglich.`);
  }
  const kennzahlen = zaehleBeladung(eingabe.inhalt);
  const jetzt = new Date().toISOString();
  try {
    await db.batch([
      db
        .prepare(
          `INSERT INTO beladungen
             (id, titel, titel_vergleich, inhalt, wagen, kisten, version, angelegt_am, angelegt_von,
              geaendert_am, geaendert_von)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
        )
        .bind(
          eingabe.id,
          eingabe.titel,
          namenVergleich(eingabe.titel),
          JSON.stringify(eingabe.inhalt),
          kennzahlen.wagen,
          kennzahlen.kisten,
          jetzt,
          identitaet.email,
          jetzt,
          identitaet.email,
        ),
      ...eingabe.fahrzeugIds.map((fahrzeugId) =>
        db
          .prepare('INSERT INTO beladung_fahrzeuge (fahrzeug_id, beladung_id) VALUES (?, ?)')
          .bind(fahrzeugId, eingabe.id),
      ),
    ]);
  } catch (ursache) {
    if (istTitelKollision(ursache)) return stammdatenNameVergeben('Diese Beladung gibt es schon.');
    if (istFahrzeugKollision(ursache)) return fahrzeugVergeben();
    if (istKennungsKollision(ursache)) {
      return bereitsVorhanden('Eine Beladung mit dieser Kennung existiert bereits.');
    }
    throw ursache;
  }
  return jsonAntwort(
    beladungJson(
      {
        id: eingabe.id,
        titel: eingabe.titel,
        wagen: kennzahlen.wagen,
        kisten: kennzahlen.kisten,
        version: 1,
        geaendert_am: jetzt,
        geaendert_von: identitaet.email,
      },
      eingabe.inhalt,
      [...eingabe.fahrzeugIds].sort(),
    ),
    201,
    { ETag: starkesEtag(1) },
  );
}

export async function aktualisiereBeladung(
  anfrage: Request,
  db: D1Database,
  id: string,
  identitaet: Benutzer,
): Promise<Response> {
  const version = erwarteteVersion(anfrage);
  if (version instanceof Response) return version;
  const eingabe = await pruefeEingabe(anfrage, db, id);
  if (eingabe instanceof Response) return eingabe;
  if (eingabe.id !== id) return ungueltig('Ungültige Beladung.');
  const kennzahlen = zaehleBeladung(eingabe.inhalt);
  const jetzt = new Date().toISOString();

  // Ein Wagen oder eine Kiste, die ein Aufbau als Herkunft nennt, lässt sich nicht aus der Beladung nehmen.
  const gespeichert = await db
    .prepare('SELECT inhalt FROM beladungen WHERE id = ?')
    .bind(id)
    .first<{ inhalt: string }>();
  if (gespeichert) {
    const alt = leseBeladungInhalt(gespeichert.inhalt);
    const neuerInhalt = new Map(
      [...eingabe.inhalt.wagen, ...eingabe.inhalt.faecher].map((w) => [w.id, w]),
    );
    for (const wagen of [...alt.wagen, ...alt.faecher]) {
      const neu = neuerInhalt.get(wagen.id);
      const entfallen = neu
        ? wagen.kisten
            .filter((k) => !neu.kisten.some((n) => n.kisteId === k.kisteId))
            .map((k) => k.kisteId)
        : [];
      if (
        (!neu && (await aufbauHerkunftVerweistAuf(db, id, wagen.id, null))) ||
        (
          await Promise.all(entfallen.map((k) => aufbauHerkunftVerweistAuf(db, id, wagen.id, k)))
        ).some(Boolean)
      ) {
        return stammdatenInNutzung(
          'Ein Wagen, ein Fach oder eine Kiste dieser Beladung wird in einem Aufbau als Herkunft verwendet.',
        );
      }
    }
  }

  // Die Zuordnung nur anfassen, wenn sie sich geändert hat (jede Zeile ist ein Schreibvorgang).
  const aktuell = await db
    .prepare('SELECT fahrzeug_id FROM beladung_fahrzeuge WHERE beladung_id = ?')
    .bind(id)
    .all<{ fahrzeug_id: string }>();
  const bisher = aktuell.results.map((z) => z.fahrzeug_id).sort();
  const neu = [...eingabe.fahrzeugIds].sort();
  const zuordnungGeaendert = bisher.length !== neu.length || bisher.some((f, i) => f !== neu[i]);

  // Alles in einer Folge, jede Zuordnungsanweisung an die erwartete Version gebunden: bei einem
  // Versionskonflikt ändern sie nichts, und die letzte Anweisung meldet keinen Treffer.
  const bedingung = 'EXISTS (SELECT 1 FROM beladungen WHERE id = ? AND version = ?)';
  const anweisungen = [];
  if (zuordnungGeaendert) {
    anweisungen.push(
      db
        .prepare(`DELETE FROM beladung_fahrzeuge WHERE beladung_id = ? AND ${bedingung}`)
        .bind(id, id, version),
      ...neu.map((fahrzeugId) =>
        db
          .prepare(
            `INSERT INTO beladung_fahrzeuge (fahrzeug_id, beladung_id) SELECT ?, ? WHERE ${bedingung}`,
          )
          .bind(fahrzeugId, id, id, version),
      ),
    );
  }
  anweisungen.push(
    db
      .prepare(
        `UPDATE beladungen
         SET titel = ?, titel_vergleich = ?, inhalt = ?, wagen = ?, kisten = ?,
             geaendert_am = ?, geaendert_von = ?, version = version + 1
         WHERE id = ? AND version = ?`,
      )
      .bind(
        eingabe.titel,
        namenVergleich(eingabe.titel),
        JSON.stringify(eingabe.inhalt),
        kennzahlen.wagen,
        kennzahlen.kisten,
        jetzt,
        identitaet.email,
        id,
        version,
      ),
  );
  let ergebnisse;
  try {
    ergebnisse = await db.batch(anweisungen);
  } catch (ursache) {
    if (istTitelKollision(ursache)) return stammdatenNameVergeben('Diese Beladung gibt es schon.');
    if (istFahrzeugKollision(ursache)) return fahrzeugVergeben();
    throw ursache;
  }
  const letztes = ergebnisse[ergebnisse.length - 1];
  if (!letztes || letztes.meta.changes === 0) return await ablehnungOhneTreffer(db, id);
  return jsonAntwort(
    beladungJson(
      {
        id: eingabe.id,
        titel: eingabe.titel,
        wagen: kennzahlen.wagen,
        kisten: kennzahlen.kisten,
        version: version + 1,
        geaendert_am: jetzt,
        geaendert_von: identitaet.email,
      },
      eingabe.inhalt,
      neu,
    ),
    200,
    { ETag: starkesEtag(version + 1) },
  );
}

export async function loescheBeladung(
  anfrage: Request,
  db: D1Database,
  id: string,
): Promise<Response> {
  const version = erwarteteVersion(anfrage);
  if (version instanceof Response) return version;
  if (await aufbauVerweistAuf(db, 'beladungId', id)) {
    return stammdatenInNutzung('Diese Beladung wird in einem Aufbau als Herkunft verwendet.');
  }
  // Die Zuordnungszeilen entfallen über `ON DELETE CASCADE`.
  const ergebnis = await db
    .prepare('DELETE FROM beladungen WHERE id = ? AND version = ?')
    .bind(id, version)
    .run();
  if (ergebnis.meta.changes === 0) return await ablehnungOhneTreffer(db, id);
  return new Response(null, { status: 204 });
}

async function ablehnungOhneTreffer(db: D1Database, id: string): Promise<Response> {
  const vorhanden = await db
    .prepare('SELECT id FROM beladungen WHERE id = ?')
    .bind(id)
    .first<{ id: string }>();
  return vorhanden
    ? versionskonflikt('Die Beladung wurde zwischenzeitlich geändert. Bitte neu laden.')
    : nichtGefunden();
}
