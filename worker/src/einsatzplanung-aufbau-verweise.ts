import {
  type AufbauHerkunft,
  type AufbauInhalt,
  sammleVerweise,
} from './einsatzplanung-aufbau-pruefung';
import { leseBeladungInhalt, type BeladungInhalt } from './einsatzplanung-beladung-pruefung';
import { ungueltig } from './einsatzplanung-gemeinsam';
import { leseGespeichertePlaetze } from './einsatzplanung-stammdaten';

/** D1 erlaubt höchstens 100 gebundene Werte je Anweisung; mit Reserve in Blöcken abfragen. */
const BLOCK = 80;

async function zaehleVorhandene(
  db: D1Database,
  tabelle: 'artikel' | 'lager',
  ids: string[],
): Promise<number> {
  let n = 0;
  for (let i = 0; i < ids.length; i += BLOCK) {
    const teil = ids.slice(i, i + BLOCK);
    const treffer = await db
      .prepare(
        `SELECT COUNT(*) AS n FROM ${tabelle} WHERE id IN (${teil.map(() => '?').join(', ')})`,
      )
      .bind(...teil)
      .first<{ n: number }>();
    n += treffer?.n ?? 0;
  }
  return n;
}

/** Gehört jeder Platz (`lagerId/platzId`) zu dem Lager, mit dem er im Aufbau steht? */
async function plaetzeGehoeren(db: D1Database, schluessel: string[]): Promise<boolean> {
  const lagerIds = [...new Set(schluessel.map((k) => k.split('/')[0]!))];
  const vorhanden = new Set<string>();
  for (let i = 0; i < lagerIds.length; i += BLOCK) {
    const teil = lagerIds.slice(i, i + BLOCK);
    const zeilen = await db
      .prepare(`SELECT id, plaetze FROM lager WHERE id IN (${teil.map(() => '?').join(', ')})`)
      .bind(...teil)
      .all<{ id: string; plaetze: string }>();
    for (const zeile of zeilen.results) {
      for (const platz of leseGespeichertePlaetze(zeile.plaetze)) {
        vorhanden.add(`${zeile.id}/${platz.id}`);
      }
    }
  }
  return schluessel.every((k) => vorhanden.has(k));
}

/** Gibt es zu jeder Herkunft die Beladung, den Wagen oder das Fach darin und – falls genannt – die Kiste auf dem Wagen? */
async function herkuenfteGibtEs(db: D1Database, herkuenfte: AufbauHerkunft[]): Promise<boolean> {
  const beladungIds = [...new Set(herkuenfte.map((h) => h.beladungId))];
  const inhalte = new Map<string, BeladungInhalt>();
  for (let i = 0; i < beladungIds.length; i += BLOCK) {
    const teil = beladungIds.slice(i, i + BLOCK);
    const zeilen = await db
      .prepare(`SELECT id, inhalt FROM beladungen WHERE id IN (${teil.map(() => '?').join(', ')})`)
      .bind(...teil)
      .all<{ id: string; inhalt: string }>();
    // In der Spalte liegt bereits geprüftes JSON aus einem früheren Schreibvorgang.
    for (const zeile of zeilen.results) inhalte.set(zeile.id, leseBeladungInhalt(zeile.inhalt));
  }
  return herkuenfte.every((h) => {
    // `wagenId` nennt einen Wagen oder ein Fach; die Kennungen sind im Inhalt eindeutig.
    const inhalt = inhalte.get(h.beladungId);
    const wagen = [...(inhalt?.wagen ?? []), ...(inhalt?.faecher ?? [])].find(
      (w) => w.id === h.wagenId,
    );
    return !!wagen && (h.kisteId === null || wagen.kisten.some((k) => k.kisteId === h.kisteId));
  });
}

/** Prüft Artikel und Lager, auf die ein Aufbau verweist; liefert die abweisende Antwort oder `null`. */
export async function pruefeAufbauVerweise(
  db: D1Database,
  inhalt: AufbauInhalt,
): Promise<Response | null> {
  const { artikelIds, lagerIds, plaetze, herkuenfte } = sammleVerweise(inhalt);
  const artikel = [...artikelIds];
  if (artikel.length > 0 && (await zaehleVorhandene(db, 'artikel', artikel)) !== artikel.length) {
    return ungueltig('Ein Artikel des Aufbaus gibt es nicht.');
  }
  const lager = [...lagerIds];
  if (lager.length > 0 && (await zaehleVorhandene(db, 'lager', lager)) !== lager.length) {
    return ungueltig('Ein Lager des Aufbaus gibt es nicht.');
  }
  if (plaetze.size > 0 && !(await plaetzeGehoeren(db, [...plaetze.keys()]))) {
    return ungueltig('Ein Platz des Aufbaus gehört nicht zu seinem Lager.');
  }
  if (herkuenfte.length > 0 && !(await herkuenfteGibtEs(db, herkuenfte))) {
    return ungueltig('Eine Herkunft des Aufbaus gibt es nicht in der Beladung.');
  }
  return null;
}

/** Verweist ein gespeicherter Aufbau oder eine Aufbau-Vorlage auf diese Kennung? Für den Löschschutz. */
export async function aufbauVerweistAuf(
  db: D1Database,
  feld: 'artikelId' | 'lagerId' | 'platzId' | 'beladungId',
  id: string,
): Promise<boolean> {
  // Kennungen sind UUIDs ohne LIKE-Sonderzeichen; der Inhalt steht als kompaktes JSON.
  const muster = `%"${feld}":"${id}"%`;
  // Auch loses Material auf einem Wagen der Beladung verweist auf Katalogartikel (`"artikelId"`).
  for (const tabelle of ['aufbauten', 'aufbau_vorlagen', 'beladungen']) {
    const treffer = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${tabelle} WHERE inhalt LIKE ?`)
      .bind(muster)
      .first<{ n: number }>();
    if ((treffer?.n ?? 0) > 0) return true;
  }
  return false;
}

/**
 * Nennt ein gespeicherter Aufbau oder eine Aufbau-Vorlage diesen Wagen (und – falls angegeben – diese Kiste) einer
 * Beladung als Herkunft? Für den Schutz beim Entfernen aus der Beladung. Die Herkunft steht als
 * `{"beladungId":…,"wagenId":…,"kisteId":…}` im kompakten JSON; bei `kisteId = null` genügt der Wagen.
 */
export async function aufbauHerkunftVerweistAuf(
  db: D1Database,
  beladungId: string,
  wagenId: string,
  kisteId: string | null,
): Promise<boolean> {
  const muster =
    kisteId === null
      ? `%"beladungId":"${beladungId}","wagenId":"${wagenId}"%`
      : `%"beladungId":"${beladungId}","wagenId":"${wagenId}","kisteId":"${kisteId}"%`;
  for (const tabelle of ['aufbauten', 'aufbau_vorlagen']) {
    const treffer = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${tabelle} WHERE inhalt LIKE ?`)
      .bind(muster)
      .first<{ n: number }>();
    if ((treffer?.n ?? 0) > 0) return true;
  }
  return false;
}
