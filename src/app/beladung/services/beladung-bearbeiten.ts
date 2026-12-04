import {
  BELADUNG_GRENZEN,
  BeladungFach,
  BeladungInhalt,
  BeladungPlatz,
  BeladungWagen,
  Ladeflaeche,
} from '../models/beladung.model';
import { istGueltigeMenge } from '../../einsatz/services/stammdaten-pruefung';
import { klemmeAnRaster } from './beladung-platz';

/**
 * Reine Änderungen am Inhalt einer Beladung. Jede Funktion liefert einen neuen Inhalt oder – wenn nichts
 * zu ändern ist oder eine Grenze erreicht wäre – denselben unveränderten Inhalt zurück.
 */

/** Eine Einheit ist ein Wagen oder ein Fach; Kisten und Material arbeiten auf beiden gleich. Ids sind eindeutig. */
function ersetzeEinheit(
  inhalt: BeladungInhalt,
  id: string,
  aendern: <T extends BeladungFach>(einheit: T) => T,
): BeladungInhalt {
  const wagenIndex = inhalt.wagen.findIndex((w) => w.id === id);
  if (wagenIndex >= 0) {
    const neu = aendern(inhalt.wagen[wagenIndex]);
    if (neu === inhalt.wagen[wagenIndex]) return inhalt;
    return { ...inhalt, wagen: inhalt.wagen.map((w, i) => (i === wagenIndex ? neu : w)) };
  }
  const fachIndex = inhalt.faecher.findIndex((f) => f.id === id);
  if (fachIndex < 0) return inhalt;
  const neu = aendern(inhalt.faecher[fachIndex]);
  if (neu === inhalt.faecher[fachIndex]) return inhalt;
  return { ...inhalt, faecher: inhalt.faecher.map((f, i) => (i === fachIndex ? neu : f)) };
}

function ersetzeWagen(
  inhalt: BeladungInhalt,
  id: string,
  aendern: (wagen: BeladungWagen) => BeladungWagen,
): BeladungInhalt {
  const index = inhalt.wagen.findIndex((w) => w.id === id);
  if (index < 0) return inhalt;
  const neu = aendern(inhalt.wagen[index]);
  if (neu === inhalt.wagen[index]) return inhalt;
  return { ...inhalt, wagen: inhalt.wagen.map((w, i) => (i === index ? neu : w)) };
}

export function flaecheSetzen(inhalt: BeladungInhalt, flaeche: Ladeflaeche): BeladungInhalt {
  const spalten = Math.max(1, Math.min(BELADUNG_GRENZEN.spaltenMax, Math.trunc(flaeche.spalten)));
  const zeilen = Math.max(1, Math.min(BELADUNG_GRENZEN.zeilenMax, Math.trunc(flaeche.zeilen)));
  if (spalten === inhalt.ladeflaeche.spalten && zeilen === inhalt.ladeflaeche.zeilen) return inhalt;
  return klemmeAnRaster(inhalt, { spalten, zeilen });
}

export function wagenHinzufuegen(inhalt: BeladungInhalt, name: string): BeladungInhalt {
  const bereinigt = name.trim();
  if (bereinigt === '' || inhalt.wagen.length >= BELADUNG_GRENZEN.wagen) return inhalt;
  const wagen: BeladungWagen = {
    id: crypto.randomUUID(),
    name: bereinigt.slice(0, BELADUNG_GRENZEN.wagenName),
    untertitel: '',
    platz: null,
    kisten: [],
    material: [],
  };
  return { ...inhalt, wagen: [...inhalt.wagen, wagen] };
}

export function wagenAendern(
  inhalt: BeladungInhalt,
  id: string,
  aenderung: Partial<Pick<BeladungWagen, 'name' | 'untertitel'>>,
): BeladungInhalt {
  return ersetzeWagen(inhalt, id, (wagen) => {
    const name = (aenderung.name ?? wagen.name).trim().slice(0, BELADUNG_GRENZEN.wagenName);
    const untertitel = (aenderung.untertitel ?? wagen.untertitel)
      .trim()
      .slice(0, BELADUNG_GRENZEN.wagenName);
    // Ein leerer Name gilt nicht; der alte bleibt.
    const neuerName = name === '' ? wagen.name : name;
    return neuerName === wagen.name && untertitel === wagen.untertitel
      ? wagen
      : { ...wagen, name: neuerName, untertitel };
  });
}

/** Setzt den Platz; Werte außerhalb des Rasters werden eingeklemmt, `null` nimmt den Wagen vom Platz. */
export function wagenPlatzSetzen(
  inhalt: BeladungInhalt,
  id: string,
  platz: BeladungPlatz | null,
): BeladungInhalt {
  const { spalten, zeilen } = inhalt.ladeflaeche;
  const klemmen = (wert: number, max: number) => Math.max(1, Math.min(max, Math.trunc(wert)));
  let neu: BeladungPlatz | null = null;
  if (platz) {
    const zeile = klemmen(platz.zeile, zeilen);
    const spalte = klemmen(platz.spalte, spalten);
    neu = {
      zeile,
      spalte,
      laenge: klemmen(platz.laenge, zeilen - zeile + 1),
      breite: klemmen(platz.breite, spalten - spalte + 1),
    };
  }
  return ersetzeWagen(inhalt, id, (wagen) =>
    JSON.stringify(wagen.platz) === JSON.stringify(neu) ? wagen : { ...wagen, platz: neu },
  );
}

export function wagenEntfernen(inhalt: BeladungInhalt, id: string): BeladungInhalt {
  return inhalt.wagen.some((w) => w.id === id)
    ? { ...inhalt, wagen: inhalt.wagen.filter((w) => w.id !== id) }
    : inhalt;
}

/** Verschiebt einen Wagen in der Reihenfolge um `schritt` Plätze (negativ: nach vorn in der Liste). */
export function wagenVerschieben(
  inhalt: BeladungInhalt,
  id: string,
  schritt: number,
): BeladungInhalt {
  const von = inhalt.wagen.findIndex((w) => w.id === id);
  const nach = von + schritt;
  if (von < 0 || nach < 0 || nach >= inhalt.wagen.length || nach === von) return inhalt;
  const wagen = [...inhalt.wagen];
  const [wagenZeile] = wagen.splice(von, 1);
  wagen.splice(nach, 0, wagenZeile);
  return { ...inhalt, wagen };
}

/** Legt eine Kiste auf den Wagen; ist sie schon da, steigt die Anzahl um eins (höchstens 99). */
export function kisteHinzufuegen(
  inhalt: BeladungInhalt,
  wagenId: string,
  kisteId: string,
): BeladungInhalt {
  return ersetzeEinheit(inhalt, wagenId, (wagen) => {
    const vorhanden = wagen.kisten.find((k) => k.kisteId === kisteId);
    if (vorhanden) {
      if (vorhanden.anzahl >= BELADUNG_GRENZEN.anzahlMax) return wagen;
      return {
        ...wagen,
        kisten: wagen.kisten.map((k) => (k === vorhanden ? { ...k, anzahl: k.anzahl + 1 } : k)),
      };
    }
    if (wagen.kisten.length >= BELADUNG_GRENZEN.kistenzeilenJeWagen) return wagen;
    return { ...wagen, kisten: [...wagen.kisten, { kisteId, anzahl: 1 }] };
  });
}

export function kisteAnzahlSetzen(
  inhalt: BeladungInhalt,
  wagenId: string,
  kisteId: string,
  anzahl: number,
): BeladungInhalt {
  const neu = Math.trunc(anzahl);
  if (!Number.isFinite(neu) || neu < 1 || neu > BELADUNG_GRENZEN.anzahlMax) return inhalt;
  return ersetzeEinheit(inhalt, wagenId, (wagen) => {
    const zeile = wagen.kisten.find((k) => k.kisteId === kisteId);
    if (!zeile || zeile.anzahl === neu) return wagen;
    return { ...wagen, kisten: wagen.kisten.map((k) => (k === zeile ? { ...k, anzahl: neu } : k)) };
  });
}

export function kisteEntfernen(
  inhalt: BeladungInhalt,
  wagenId: string,
  kisteId: string,
): BeladungInhalt {
  return ersetzeEinheit(inhalt, wagenId, (wagen) =>
    wagen.kisten.some((k) => k.kisteId === kisteId)
      ? { ...wagen, kisten: wagen.kisten.filter((k) => k.kisteId !== kisteId) }
      : wagen,
  );
}

/** Zahl der Kisten (mit Anzahl) und der Kistenzeilen eines Wagens. */
export function kistenSumme(wagen: BeladungFach): number {
  return wagen.kisten.reduce((summe, k) => summe + k.anzahl, 0);
}

/** Kennzahlen einer Beladung wie im Worker: Zahl der Wagen und Summe der Kisten. */
export function zaehle(inhalt: BeladungInhalt): { wagen: number; kisten: number } {
  return {
    wagen: inhalt.wagen.length,
    kisten: [...inhalt.wagen, ...inhalt.faecher].reduce(
      (summe, einheit) => summe + kistenSumme(einheit),
      0,
    ),
  };
}

/** Legt einen Katalogartikel lose auf den Wagen; ist er schon da, steigt die Menge um eins. */
export function materialArtikelHinzufuegen(
  inhalt: BeladungInhalt,
  wagenId: string,
  artikelId: string,
): BeladungInhalt {
  return ersetzeEinheit(inhalt, wagenId, (wagen) => {
    const vorhanden = wagen.material.find((m) => m.art === 'artikel' && m.artikelId === artikelId);
    if (vorhanden) {
      const menge = Math.round((vorhanden.menge + 1) * 1000) / 1000;
      if (!istGueltigeMenge(menge)) return wagen;
      return {
        ...wagen,
        material: wagen.material.map((m) => (m === vorhanden ? { ...m, menge } : m)),
      };
    }
    if (wagen.material.length >= BELADUNG_GRENZEN.materialJeWagen) return wagen;
    return {
      ...wagen,
      material: [
        ...wagen.material,
        { art: 'artikel', id: crypto.randomUUID(), artikelId, menge: 1, bemerkung: '' },
      ],
    };
  });
}

/** Legt einen freien Artikel (nur Name, Einheit später) lose auf den Wagen. */
export function materialFreiHinzufuegen(
  inhalt: BeladungInhalt,
  wagenId: string,
  name: string,
): BeladungInhalt {
  const bereinigt = name.trim().replace(/\s+/g, ' ');
  if (bereinigt === '') return inhalt;
  return ersetzeEinheit(inhalt, wagenId, (wagen) =>
    wagen.material.length >= BELADUNG_GRENZEN.materialJeWagen
      ? wagen
      : {
          ...wagen,
          material: [
            ...wagen.material,
            {
              art: 'frei',
              id: crypto.randomUUID(),
              name: bereinigt.slice(0, BELADUNG_GRENZEN.materialName),
              einheit: '',
              menge: 1,
              bemerkung: '',
            },
          ],
        },
  );
}

export interface MaterialAenderung {
  menge?: number;
  bemerkung?: string;
  /** Nur bei einem freien Artikel. */
  name?: string;
  /** Nur bei einem freien Artikel; ein Katalogartikel trägt die Einheit des Katalogs. */
  einheit?: string;
}

/** Ändert Menge, Bemerkung und (bei einem freien Artikel) Name und Einheit; Ungültiges bleibt wirkungslos. */
export function materialAendern(
  inhalt: BeladungInhalt,
  wagenId: string,
  id: string,
  aenderung: MaterialAenderung,
): BeladungInhalt {
  return ersetzeEinheit(inhalt, wagenId, (wagen) => {
    const index = wagen.material.findIndex((m) => m.id === id);
    if (index < 0) return wagen;
    const alt = wagen.material[index];
    let neu = alt;
    if (
      aenderung.menge !== undefined &&
      istGueltigeMenge(aenderung.menge) &&
      aenderung.menge !== alt.menge
    ) {
      neu = { ...neu, menge: aenderung.menge };
    }
    if (aenderung.bemerkung !== undefined) {
      const bemerkung = aenderung.bemerkung.trim().slice(0, BELADUNG_GRENZEN.materialBemerkung);
      if (bemerkung !== neu.bemerkung) neu = { ...neu, bemerkung };
    }
    if (neu.art === 'frei') {
      if (aenderung.name !== undefined) {
        const name = aenderung.name
          .trim()
          .replace(/\s+/g, ' ')
          .slice(0, BELADUNG_GRENZEN.materialName);
        if (name !== '' && name !== neu.name) neu = { ...neu, name };
      }
      if (aenderung.einheit !== undefined) {
        const einheit = aenderung.einheit.trim().slice(0, BELADUNG_GRENZEN.materialEinheit);
        if (einheit !== neu.einheit) neu = { ...neu, einheit };
      }
    }
    if (neu === alt) return wagen;
    return { ...wagen, material: wagen.material.map((m, i) => (i === index ? neu : m)) };
  });
}

export function materialEntfernen(
  inhalt: BeladungInhalt,
  wagenId: string,
  id: string,
): BeladungInhalt {
  return ersetzeEinheit(inhalt, wagenId, (wagen) =>
    wagen.material.some((m) => m.id === id)
      ? { ...wagen, material: wagen.material.filter((m) => m.id !== id) }
      : wagen,
  );
}

export type Platzierung = 'ok' | 'unbekannt' | 'ausserhalb' | 'belegt';

/**
 * Passt der Wagen mit seiner Größe (ohne Platz: ein Stellplatz) so auf Zeile und Spalte? Er darf nicht über das
 * Raster hinausragen und keinen Stellplatz eines anderen Wagens belegen; sein eigener alter Platz zählt nicht.
 */
export function pruefePlatzierung(
  inhalt: BeladungInhalt,
  wagenId: string,
  zeile: number,
  spalte: number,
): Platzierung {
  const wagen = inhalt.wagen.find((w) => w.id === wagenId);
  if (!wagen) return 'unbekannt';
  const laenge = wagen.platz?.laenge ?? 1;
  const breite = wagen.platz?.breite ?? 1;
  const { spalten, zeilen } = inhalt.ladeflaeche;
  if (zeile < 1 || spalte < 1 || zeile - 1 + laenge > zeilen || spalte - 1 + breite > spalten) {
    return 'ausserhalb';
  }
  const belegt = new Set<string>();
  for (const andere of inhalt.wagen) {
    if (andere.id === wagenId || !andere.platz) continue;
    for (let z = andere.platz.zeile; z < andere.platz.zeile + andere.platz.laenge; z++) {
      for (let s = andere.platz.spalte; s < andere.platz.spalte + andere.platz.breite; s++) {
        belegt.add(`${z}/${s}`);
      }
    }
  }
  for (let z = zeile; z < zeile + laenge; z++) {
    for (let s = spalte; s < spalte + breite; s++) if (belegt.has(`${z}/${s}`)) return 'belegt';
  }
  return 'ok';
}

/** Setzt den Wagen mit unveränderter Größe auf Zeile und Spalte; passt er nicht, bleibt der Inhalt unverändert. */
export function wagenAufPlatz(
  inhalt: BeladungInhalt,
  wagenId: string,
  zeile: number,
  spalte: number,
): BeladungInhalt {
  if (pruefePlatzierung(inhalt, wagenId, zeile, spalte) !== 'ok') return inhalt;
  const platz = inhalt.wagen.find((w) => w.id === wagenId)?.platz;
  return wagenPlatzSetzen(inhalt, wagenId, {
    zeile,
    spalte,
    laenge: platz?.laenge ?? 1,
    breite: platz?.breite ?? 1,
  });
}

/** Neues Fach am Ende der Liste; die Reihenfolge ist die Fachnummer. */
export function fachHinzufuegen(inhalt: BeladungInhalt, name: string): BeladungInhalt {
  const bereinigt = name.trim();
  if (bereinigt === '' || inhalt.faecher.length >= BELADUNG_GRENZEN.faecher) return inhalt;
  const fach: BeladungFach = {
    id: crypto.randomUUID(),
    name: bereinigt.slice(0, BELADUNG_GRENZEN.wagenName),
    untertitel: '',
    kisten: [],
    material: [],
  };
  return { ...inhalt, faecher: [...inhalt.faecher, fach] };
}

export function fachAendern(
  inhalt: BeladungInhalt,
  id: string,
  aenderung: Partial<Pick<BeladungFach, 'name' | 'untertitel'>>,
): BeladungInhalt {
  return ersetzeEinheit(inhalt, id, (fach) => {
    const name = (aenderung.name ?? fach.name).trim().slice(0, BELADUNG_GRENZEN.wagenName);
    const untertitel = (aenderung.untertitel ?? fach.untertitel)
      .trim()
      .slice(0, BELADUNG_GRENZEN.wagenName);
    const neuerName = name === '' ? fach.name : name;
    return neuerName === fach.name && untertitel === fach.untertitel
      ? fach
      : { ...fach, name: neuerName, untertitel };
  });
}

export function fachEntfernen(inhalt: BeladungInhalt, id: string): BeladungInhalt {
  return inhalt.faecher.some((f) => f.id === id)
    ? { ...inhalt, faecher: inhalt.faecher.filter((f) => f.id !== id) }
    : inhalt;
}

/** Verschiebt ein Fach in der Reihenfolge um `schritt` Plätze. */
export function fachVerschieben(
  inhalt: BeladungInhalt,
  id: string,
  schritt: number,
): BeladungInhalt {
  const von = inhalt.faecher.findIndex((f) => f.id === id);
  const nach = von + schritt;
  if (von < 0 || nach < 0 || nach >= inhalt.faecher.length || nach === von) return inhalt;
  const faecher = [...inhalt.faecher];
  const [fach] = faecher.splice(von, 1);
  faecher.splice(nach, 0, fach);
  return { ...inhalt, faecher };
}
