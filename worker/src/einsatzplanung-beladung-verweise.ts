import {
  sammleArtikelIds,
  sammleKistenIds,
  type BeladungInhalt,
} from './einsatzplanung-beladung-pruefung';
import { ungueltig } from './einsatzplanung-gemeinsam';

/** D1 erlaubt höchstens 100 gebundene Werte je Anweisung; mit Reserve in Blöcken abfragen. */
const BLOCK = 80;

/** Prüft, dass jede Kiste, auf die eine Beladung verweist, existiert; liefert die Abweisung oder `null`. */
export async function pruefeBeladungVerweise(
  db: D1Database,
  inhalt: BeladungInhalt,
): Promise<Response | null> {
  const ids = sammleKistenIds(inhalt);
  let vorhanden = 0;
  for (let i = 0; i < ids.length; i += BLOCK) {
    const teil = ids.slice(i, i + BLOCK);
    const treffer = await db
      .prepare(`SELECT COUNT(*) AS n FROM kisten WHERE id IN (${teil.map(() => '?').join(', ')})`)
      .bind(...teil)
      .first<{ n: number }>();
    vorhanden += treffer?.n ?? 0;
  }
  if (vorhanden !== ids.length) return ungueltig('Eine Kiste der Beladung gibt es nicht.');
  const artikel = sammleArtikelIds(inhalt);
  let artikelVorhanden = 0;
  for (let i = 0; i < artikel.length; i += BLOCK) {
    const teil = artikel.slice(i, i + BLOCK);
    const treffer = await db
      .prepare(`SELECT COUNT(*) AS n FROM artikel WHERE id IN (${teil.map(() => '?').join(', ')})`)
      .bind(...teil)
      .first<{ n: number }>();
    artikelVorhanden += treffer?.n ?? 0;
  }
  return artikelVorhanden === artikel.length
    ? null
    : ungueltig('Ein Artikel der Beladung gibt es nicht.');
}

/** Verweist eine Beladung auf diese Kiste? Für den Löschschutz der Kisten-Stammdaten. */
export async function beladungVerweistAufKiste(db: D1Database, id: string): Promise<boolean> {
  // Kennungen sind UUIDs ohne LIKE-Sonderzeichen; der Inhalt steht als kompaktes JSON.
  const treffer = await db
    .prepare('SELECT COUNT(*) AS n FROM beladungen WHERE inhalt LIKE ?')
    .bind(`%"kisteId":"${id}"%`)
    .first<{ n: number }>();
  return (treffer?.n ?? 0) > 0;
}
