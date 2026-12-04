import {
  BeladungInhalt,
  BeladungPlatz,
  BeladungWagen,
  Ladeflaeche,
} from '../models/beladung.model';

/**
 * Berechnungen rund um den Platz eines Wagens auf der Ladefläche. Der Platztext wird nie gespeichert,
 * sondern aus Platz und Raster berechnet.
 */

const LAENGS = ['vorn', 'Mitte', 'hinten'] as const;
const SEITE = ['links', 'Mitte', 'rechts'] as const;

/** Name einer Stelle auf einer Achse: erste und letzte Position heißen vorn/hinten beziehungsweise links/rechts. */
function stelle(index: number, anzahl: number, namen: readonly [string, string, string]): string {
  return index === 0 ? namen[0] : index === anzahl - 1 ? namen[2] : namen[1];
}

/** `null` bei ganzer Achse, `''` bei nur einem Platz auf der Achse, sonst „vorn“ oder „vorn bis Mitte“. */
function bereich(
  start: number,
  ende: number,
  anzahl: number,
  namen: readonly [string, string, string],
): string | null {
  if (anzahl === 1) return '';
  if (start === 0 && ende === anzahl - 1) return null;
  return ende > start
    ? `${stelle(start, anzahl, namen)} bis ${stelle(ende, anzahl, namen)}`
    : stelle(start, anzahl, namen);
}

/**
 * Platztext eines Wagens: „vorn, links“, „Mitte bis hinten, rechts“, „ganze Länge“. Ohne Platz `null`.
 * Die Platzzahl steht bewusst nicht im Text.
 */
export function platzText(platz: BeladungPlatz | null, flaeche: Ladeflaeche): string | null {
  if (!platz) return null;
  const laengs = bereich(platz.zeile - 1, platz.zeile - 2 + platz.laenge, flaeche.zeilen, LAENGS);
  const seite = bereich(platz.spalte - 1, platz.spalte - 2 + platz.breite, flaeche.spalten, SEITE);
  const teile = [
    laengs === null ? 'ganze Länge' : laengs,
    seite === null ? 'ganze Breite' : seite,
  ].filter((teil) => teil !== '');
  return teile.length > 0 ? teile.join(', ') : 'einziger Platz';
}

/** Zahl der belegten Stellplätze, etwa für die Einrichtung. */
export function platzZahl(platz: BeladungPlatz | null): number {
  return platz ? platz.laenge * platz.breite : 0;
}

/** Klemmt alle Plätze auf ein neues Raster (kleiner gewordene Flächen schneiden Wagen ab). */
export function klemmeAnRaster(inhalt: BeladungInhalt, flaeche: Ladeflaeche): BeladungInhalt {
  return {
    ...inhalt,
    ladeflaeche: flaeche,
    wagen: inhalt.wagen.map((wagen) => {
      const platz = wagen.platz;
      if (!platz) return wagen;
      const zeile = Math.min(platz.zeile, flaeche.zeilen);
      const spalte = Math.min(platz.spalte, flaeche.spalten);
      const geklemmt: BeladungPlatz = {
        zeile,
        spalte,
        laenge: Math.min(platz.laenge, flaeche.zeilen - zeile + 1),
        breite: Math.min(platz.breite, flaeche.spalten - spalte + 1),
      };
      return JSON.stringify(geklemmt) === JSON.stringify(platz)
        ? wagen
        : { ...wagen, platz: geklemmt };
    }),
  };
}

export interface PlanFeld {
  /** Wagen-Id, `null` bei einem freien Stellplatz. */
  wagenId: string | null;
  nummer: number | null;
  name: string;
  zeile: number;
  spalte: number;
  laenge: number;
  breite: number;
}

/**
 * Felder des Grundrisses: ein Feld je Wagen mit Platz (über seine Plätze) und ein Feld je freiem
 * Stellplatz. Überschneidende Wagen werden beide gezeigt (die Warnung erscheint an anderer Stelle).
 */
export function planFelder(inhalt: BeladungInhalt): PlanFeld[] {
  const felder: PlanFeld[] = [];
  const belegt = new Set<string>();
  inhalt.wagen.forEach((wagen: BeladungWagen, index) => {
    if (!wagen.platz) return;
    felder.push({
      wagenId: wagen.id,
      nummer: index + 1,
      name: wagen.name,
      zeile: wagen.platz.zeile,
      spalte: wagen.platz.spalte,
      laenge: wagen.platz.laenge,
      breite: wagen.platz.breite,
    });
    for (let z = wagen.platz.zeile; z < wagen.platz.zeile + wagen.platz.laenge; z++) {
      for (let s = wagen.platz.spalte; s < wagen.platz.spalte + wagen.platz.breite; s++) {
        belegt.add(`${z}/${s}`);
      }
    }
  });
  for (let zeile = 1; zeile <= inhalt.ladeflaeche.zeilen; zeile++) {
    for (let spalte = 1; spalte <= inhalt.ladeflaeche.spalten; spalte++) {
      if (!belegt.has(`${zeile}/${spalte}`)) {
        felder.push({ wagenId: null, nummer: null, name: '', zeile, spalte, laenge: 1, breite: 1 });
      }
    }
  }
  return felder;
}
