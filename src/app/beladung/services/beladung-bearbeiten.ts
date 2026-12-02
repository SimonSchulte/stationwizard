import {
  BELADUNG_GRENZEN,
  BeladungInhalt,
  BeladungPlatz,
  BeladungWagen,
  Ladeflaeche,
} from '../models/beladung.model';
import { klemmeAnRaster } from './beladung-platz';

/**
 * Reine Änderungen am Inhalt einer Beladung. Jede Funktion liefert einen neuen Inhalt oder – wenn nichts
 * zu ändern ist oder eine Grenze erreicht wäre – denselben unveränderten Inhalt zurück.
 */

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
  return ersetzeWagen(inhalt, wagenId, (wagen) => {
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
  return ersetzeWagen(inhalt, wagenId, (wagen) => {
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
  return ersetzeWagen(inhalt, wagenId, (wagen) =>
    wagen.kisten.some((k) => k.kisteId === kisteId)
      ? { ...wagen, kisten: wagen.kisten.filter((k) => k.kisteId !== kisteId) }
      : wagen,
  );
}

/** Zahl der Kisten (mit Anzahl) und der Kistenzeilen eines Wagens. */
export function kistenSumme(wagen: BeladungWagen): number {
  return wagen.kisten.reduce((summe, k) => summe + k.anzahl, 0);
}

/** Kennzahlen einer Beladung wie im Worker: Zahl der Wagen und Summe der Kisten. */
export function zaehle(inhalt: BeladungInhalt): { wagen: number; kisten: number } {
  return {
    wagen: inhalt.wagen.length,
    kisten: inhalt.wagen.reduce((summe, wagen) => summe + kistenSumme(wagen), 0),
  };
}
