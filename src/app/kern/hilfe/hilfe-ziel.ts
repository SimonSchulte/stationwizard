import type { HILFE_KAPITEL } from './hilfe-inhalt';

type Inhalt = typeof HILFE_KAPITEL;

/**
 * Gültige Sprungziele der Hilfe: `kapitel` oder `kapitel/abschnitt`. Aus dem Inhalt abgeleitet,
 * damit ein Verweis auf ein umbenanntes Kapitel schon beim Bauen auffällt. Nur ein Typ – die
 * Texte selbst werden dadurch nicht geladen.
 */
export type HilfeZiel = {
  [K in keyof Inhalt & string]: K | `${K}/${keyof Inhalt[K]['abschnitte'] & string}`;
}[keyof Inhalt & string];
