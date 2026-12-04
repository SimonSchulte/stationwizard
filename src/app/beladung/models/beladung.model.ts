/**
 * Beladung (Konzept `docs/konzept-beladung.md`): die dauerhafte Ordnung eines Fahrzeugtyps aus
 * Ladefläche (Raster), Wagen mit Platz und Kisten der Kisten-Stammdaten. Neue Domänenbegriffe sind
 * deutsch; die Grenzen stehen gleich im Worker (`einsatzplanung-beladung-pruefung.ts`).
 */

/** Grenzen laut Vertrag; der Worker prüft dieselben Werte. Gemeinsam ändern. */
export const BELADUNG_GRENZEN = {
  beladungen: 50,
  spaltenMax: 4,
  zeilenMax: 8,
  wagen: 30,
  faecher: 30,
  kistenzeilenJeWagen: 50,
  materialJeWagen: 60,
  materialName: 100,
  materialEinheit: 20,
  materialBemerkung: 200,
  wagenName: 60,
  titel: 100,
  fahrzeuge: 20,
  anzahlMax: 99,
} as const;

/** Platz eines Wagens auf der Ladefläche: Startzeile und -spalte (ab 1), Länge und Breite in Stellplätzen. */
export interface BeladungPlatz {
  zeile: number;
  spalte: number;
  laenge: number;
  breite: number;
}

/** Eine Kiste der Kisten-Stammdaten auf einem Wagen; `anzahl` zählt gleiche Kisten. */
export interface BeladungKistenzeile {
  kisteId: string;
  anzahl: number;
}

/** Einzelnes Material auf einem Wagen: ein Katalogartikel (je Wagen einmal) oder ein freier Artikel. */
export interface BeladungMaterialArtikel {
  art: 'artikel';
  id: string;
  artikelId: string;
  menge: number;
  bemerkung: string;
}

/** Freier Artikel: Name und Einheit stehen auf dem Wagen selbst, ohne Artikelkatalog. */
export interface BeladungMaterialFrei {
  art: 'frei';
  id: string;
  name: string;
  einheit: string;
  menge: number;
  bemerkung: string;
}

export type BeladungMaterial = BeladungMaterialArtikel | BeladungMaterialFrei;

/** Fach des Fahrzeugs: Kisten und loses Material ohne Platz im Raster (fest eingebaut, nicht rollbar). */
export interface BeladungFach {
  id: string;
  name: string;
  untertitel: string;
  kisten: BeladungKistenzeile[];
  /** Einzelnes Material, das lose im Fach liegt (nicht in einer Kiste). */
  material: BeladungMaterial[];
}

export interface BeladungWagen extends BeladungFach {
  /** `null`: der Wagen hat noch keinen Platz im LKW. */
  platz: BeladungPlatz | null;
}

/** Spalten laufen von links nach rechts, Zeilen von vorn (Fahrerhaus) nach hinten. */
export interface Ladeflaeche {
  spalten: number;
  zeilen: number;
}

export interface BeladungInhalt {
  ladeflaeche: Ladeflaeche;
  /** Die Reihenfolge ist die Wagennummer (ab 1). */
  wagen: BeladungWagen[];
  /** Die Reihenfolge ist die Fachnummer (ab 1). */
  faecher: BeladungFach[];
}

/** Was der Client schreibt. */
export interface Beladung {
  id: string;
  /** Fahrzeugtyp, zum Beispiel „72 GW BT02“. */
  titel: string;
  inhalt: BeladungInhalt;
  /** Fahrzeuge dieses Typs; ein Fahrzeug gehört höchstens einer Beladung. */
  fahrzeugIds: string[];
}

/** Was der Worker liefert: die Beladung samt Kennzahlen und Version. */
export interface GespeicherteBeladung extends Beladung {
  version: number;
  /** Zahl der Wagen und Summe der Kisten, nur vom Worker gesetzt. */
  wagen: number;
  kisten: number;
  geaendertAm: string;
  geaendertVon: string;
}

export const LEERE_BELADUNG_INHALT: BeladungInhalt = {
  ladeflaeche: { spalten: 2, zeilen: 3 },
  wagen: [],
  faecher: [],
};
