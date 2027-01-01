/**
 * Bausteine der Anwenderdokumentation. Texte dürfen `**fett**` (Beschriftungen, genau wie auf
 * der Seite) und Eingabebeispiele in Gravis-Zeichen enthalten, sonst keine Auszeichnung.
 */
export type HilfeBlock =
  string | { schritte: readonly string[] } | { punkte: readonly string[] } | { hinweis: string };

export interface HilfeAbschnitt {
  titel: string;
  bloecke: readonly HilfeBlock[];
}

export interface HilfeKapitel {
  titel: string;
  icon: string;
  bereich: HilfeBereich;
  /** Seite der App, die dieses Kapitel beschreibt (ohne Parameter in der Adresse). */
  seite?: string;
  einleitung: string;
  abschnitte: Readonly<Record<string, HilfeAbschnitt>>;
  /** Verwandte Stellen als `kapitel` oder `kapitel/abschnitt`; ein Test prüft, dass es sie gibt. */
  siehe?: readonly string[];
}

export const HILFE_BEREICHE = [
  'Grundlagen',
  'Kalender',
  'Einsatzplanung',
  'Personal',
  'Fahrzeuge',
  'Material',
  'Angebotswesen',
  'Offene Aufgaben',
  'Verwaltung',
] as const;
export type HilfeBereich = (typeof HILFE_BEREICHE)[number];

/** Eine Stelle mit ihrem Kapitel, für Verweise und die Suche. */
export interface HilfeVerweis {
  ziel: string;
  titel: string;
}
