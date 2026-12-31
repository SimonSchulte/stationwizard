/**
 * Sucht in fehlerhaft gelesenem Text (Kamera) die passende unter den bekannten
 * Führerscheinnummern. Nur eine zeichengenaue Übereinstimmung gilt als Treffer; alles andere ist
 * höchstens ein Vorschlag, denn die Abweichung kann auch auf der Karte oder bei HiOrg liegen.
 */

export interface NummerEintrag {
  id: string;
  nummer: string;
}

export type AbgleichErgebnis =
  | { art: 'treffer'; id: string }
  /** Nur Verwechslungen wie 0/O oder 1/I; kommt bei der Texterkennung ständig vor. */
  | { art: 'verwechselbar'; id: string }
  | { art: 'aehnlich'; id: string }
  | { art: 'mehrdeutig'; ids: string[] }
  | { art: 'keiner' };

/** Zeichen, die bei der Texterkennung leicht verwechselt werden. */
const VERWECHSLUNGEN = ['0ODQ', '1IL', '2Z', '5S', '6G', '8B', '4A'];
/** So klein, dass auch eine ganze Nummer voller Verwechslungen unter einem echten Fehler bleibt. */
const KOSTEN_VERWECHSLUNG = 0.01;
/** Höchstens zwei wirklich falsche, fehlende oder überzählige Zeichen. */
const KOSTEN_GRENZE = 2.5;
/** So viel besser muss der beste Vorschlag sein: Nummern derselben Behörde ähneln sich. */
const MINDESTABSTAND = 0.8;
/** Kürzere Einträge fänden sich in beliebigem Text wieder. */
const MINDESTLAENGE = 8;

export function nummerForm(text: string): string {
  return text.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

function ersetzungskosten(a: string, b: string): number {
  if (a === b) return 0;
  return VERWECHSLUNGEN.some((gruppe) => gruppe.includes(a) && gruppe.includes(b))
    ? KOSTEN_VERWECHSLUNG
    : 1;
}

/** Geringste Kosten, `nummer` irgendwo in `text` wiederzufinden; Text davor und danach zählt nicht. */
export function fundkosten(nummer: string, text: string): number {
  let vorher = new Array<number>(text.length + 1).fill(0);
  for (let i = 1; i <= nummer.length; i += 1) {
    const zeile = [i];
    for (let j = 1; j <= text.length; j += 1) {
      zeile[j] = Math.min(
        vorher[j - 1]! + ersetzungskosten(nummer[i - 1]!, text[j - 1]!),
        vorher[j]! + 1,
        zeile[j - 1]! + 1,
      );
    }
    vorher = zeile;
  }
  return Math.min(...vorher);
}

export function nummerAbgleichen(
  gelesen: string,
  eintraege: readonly NummerEintrag[],
): AbgleichErgebnis {
  const zeilen = gelesen
    .split('\n')
    .map(nummerForm)
    .filter((zeile) => zeile.length >= MINDESTLAENGE - KOSTEN_GRENZE);
  if (zeilen.length === 0) return { art: 'keiner' };

  const bewertet = eintraege
    .map(({ id, nummer }) => ({ id, form: nummerForm(nummer) }))
    .filter(({ form }) => form.length >= MINDESTLAENGE)
    .map(({ id, form }) => ({
      id,
      kosten: Math.min(...zeilen.map((zeile) => fundkosten(form, zeile))),
    }))
    .filter(({ kosten }) => kosten <= KOSTEN_GRENZE)
    .sort((a, b) => a.kosten - b.kosten);

  const bester = bewertet[0];
  if (!bester) return { art: 'keiner' };
  const genau = bester.kosten === 0;
  // Eine genaue Übereinstimmung schlägt jede ähnliche; nur doppelt vergebene Nummern bleiben offen.
  const nah = bewertet.filter(({ kosten }) =>
    genau ? kosten === 0 : kosten - bester.kosten < MINDESTABSTAND,
  );
  if (nah.length > 1) return { art: 'mehrdeutig', ids: nah.map(({ id }) => id) };
  const art = genau ? 'treffer' : bester.kosten < 1 ? 'verwechselbar' : 'aehnlich';
  return { art, id: bester.id };
}
