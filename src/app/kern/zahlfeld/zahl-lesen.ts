/**
 * Zahlen aus Texteingaben in deutscher Schreibweise. `null` heißt „keine gültige Zahl“ – auch bei
 * leerer oder negativer Eingabe. Nie `Number(text)` direkt verwenden: aus „84.500“ würden 84,5.
 */

/** Punkt als Tausendertrennung: „84.500“, „1.234.567“ – nicht „0.125“ oder „12.50“. */
const MIT_TAUSENDERPUNKTEN = /^[1-9]\d{0,2}(\.\d{3})+$/;

function ohneLeerraum(text: string): string {
  return text.replace(/\s/g, '');
}

/** „84500“ und „84.500“ → 84500; Nachkommastellen gelten nicht. */
export function leseGanzzahl(text: string): number | null {
  const roh = ohneLeerraum(text);
  if (MIT_TAUSENDERPUNKTEN.test(roh)) return Number(roh.replace(/\./g, ''));
  return /^\d+$/.test(roh) ? Number(roh) : null;
}

/**
 * „7,5“, „7.5“ und „1.234,5“. „1.250“ ohne Komma ist mehrdeutig (1250 oder 1,25) und gilt deshalb
 * nicht, statt still um den Faktor 1000 danebenzuliegen.
 */
export function leseDezimalzahl(text: string): number | null {
  const roh = ohneLeerraum(text);
  if (MIT_TAUSENDERPUNKTEN.test(roh)) return null;
  const [ganz = '', ...rest] = roh.split(',');
  if (rest.length === 1 && MIT_TAUSENDERPUNKTEN.test(ganz) && /^\d+$/.test(rest[0]!)) {
    return Number(`${ganz.replace(/\./g, '')}.${rest[0]}`);
  }
  return /^(\d+([.,]\d+)?|[.,]\d+)$/.test(roh) ? Number(roh.replace(',', '.')) : null;
}

/** Zahl für ein Eingabefeld, mit Dezimalkomma und ohne Tausendertrennung. */
export function zahlAlsEingabe(zahl: number | null): string {
  return zahl === null || !Number.isFinite(zahl) ? '' : String(zahl).replace('.', ',');
}
