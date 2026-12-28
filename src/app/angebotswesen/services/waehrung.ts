import { leseDezimalzahl, leseGanzzahl } from '../../kern/zahlfeld/zahl-lesen';

/** Geld wird durchgehend als Integer-Cent geführt; diese Funktionen sind der einzige Umrechnungsweg. */

const FORMATIERER = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

export function formatEuro(cent: number): string {
  return FORMATIERER.format(cent / 100);
}

/** Euro-Betrag für ein Eingabefeld (`appZahlfeld="betrag"`), Dezimalkomma, zwei Nachkommastellen, ohne Währungszeichen. */
export function centZuEuroEingabe(cent: number): string {
  return (cent / 100).toFixed(2).replace('.', ',');
}

/** Rückrichtung zu `centZuEuroEingabe`; `null` bei ungültiger oder negativer Eingabe, leer sind 0 €. */
export function euroEingabeZuCent(wert: string): number | null {
  if (wert.trim() === '') return 0;
  // Zuerst als ganze Zahl: „1.250“ sind bei Geld immer 1250 €.
  const euro = leseGanzzahl(wert) ?? leseDezimalzahl(wert);
  return euro === null ? null : Math.round(euro * 100);
}

const STUNDEN_FORMATIERER = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

/** Stunden mit deutschem Dezimalkomma („7,5“), höchstens zwei Nachkommastellen, ohne Nullen am Ende. */
export function formatStunden(stunden: number): string {
  return STUNDEN_FORMATIERER.format(stunden);
}
