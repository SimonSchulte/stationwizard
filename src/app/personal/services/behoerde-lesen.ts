import { fundkosten } from './nummer-abgleich';

/**
 * Anteil abweichender Zeichen, bis zu dem eine bereits erfasste Schreibweise übernommen wird. Eng,
 * weil sich echte Behörden ähneln („Stadt Herne“, „Stadt Hemer“).
 */
const ABWEICHUNG = 0.1;

export const DATUM = String.raw`\d{2}\s?[.,]\s?\d{2}\s?[.,]\s?\d{2,4}`;
/** Feld 4c; „4e“, „4o“ und „A“ oder „1“ statt „4“ sind übliche Lesefehler. */
const FELD_4C = /(?:^|[\s.,])[4A1]\s?[cCeoO€(]\s?[.,:;]?\s+(\p{L}.*)$/u;
/** Zweite Zeile einer langen Behörde: sie steht hinter dem Ablaufdatum (Feld 4b). */
const FORTSETZUNG = new RegExp(String.raw`^.{0,3}[bB86]\b.*?${DATUM}\s+(\p{L}.*)$`, 'u');

/**
 * Ausstellende Behörde (Feld 4c) aus dem gelesenen Text der Karte, sonst `null`. Passt sie bis auf
 * einzelne Zeichen zu genau einer schon erfassten, gilt deren Schreibweise.
 */
export function behoerdeAusText(text: string, bekannte: readonly string[]): string | null {
  const zeilen = text
    .split('\n')
    .map((zeile) => zeile.trim())
    .filter((zeile) => zeile !== '');
  const start = zeilen.findIndex((zeile) => FELD_4C.test(zeile));
  if (start < 0) return null;
  const teile = [FELD_4C.exec(zeilen[start]!)?.[1], FORTSETZUNG.exec(zeilen[start + 1] ?? '')?.[1]]
    .map((teil) => saeubern(teil ?? ''))
    .filter((teil) => teil !== '');
  const gelesen = teile.join(' ');
  if ((gelesen.match(/\p{L}/gu)?.length ?? 0) < 4 || !/^\p{Lu}/u.test(gelesen)) return null;
  return bekannteSchreibweise(gelesen, bekannte) ?? gelesen;
}

/** Entfernt Zeichen, die in Behördennamen nicht vorkommen, und Reste vom Kartenrand. */
function saeubern(text: string): string {
  return text
    .replace(/[^\p{L}\s.()/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/(?:\s[^\p{L}]*\p{L}?[^\p{L}]*)+$/u, '')
    .replace(/[\s.(/-]+$/, '')
    .trim();
}

function bekannteSchreibweise(gelesen: string, bekannte: readonly string[]): string | null {
  const form = vergleichsform(gelesen);
  const passend = bekannte.filter((behoerde) => {
    const andere = vergleichsform(behoerde);
    const grenze = Math.floor(form.length * ABWEICHUNG);
    // In beide Richtungen, damit „Bielefeld“ nicht als „Stadt Bielefeld“ gilt.
    return fundkosten(andere, form) <= grenze && fundkosten(form, andere) <= grenze;
  });
  return passend.length === 1 ? passend[0]! : null;
}

function vergleichsform(text: string): string {
  // Ohne Umlautpunkte: die gehen beim Lesen am ehesten verloren.
  return text
    .normalize('NFD')
    .toLocaleUpperCase('de')
    .replace(/[^\p{L}]/gu, '');
}
