import { istObjekt, istText } from '../../kern/text/pruefung';
import {
  BELADUNG_GRENZEN,
  Beladung,
  BeladungInhalt,
  BeladungKistenzeile,
  BeladungPlatz,
  BeladungWagen,
  GespeicherteBeladung,
} from '../models/beladung.model';

/**
 * Prüfung der Beladung im Client. Sie spiegelt `worker/src/einsatzplanung-beladung-pruefung.ts`
 * (Formen, Grenzen, Raster- und Überschneidungsregeln); beide Fassungen sind gemeinsam zu ändern.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function istZahl(wert: unknown, min: number, max: number): wert is number {
  return typeof wert === 'number' && Number.isInteger(wert) && wert >= min && wert <= max;
}

function hatNur(wert: Record<string, unknown>, erlaubt: readonly string[]): boolean {
  return Object.keys(wert).every((schluessel) => erlaubt.includes(schluessel));
}

export function istBeladungPlatz(
  wert: unknown,
  spalten: number,
  zeilen: number,
): wert is BeladungPlatz {
  if (!istObjekt(wert) || !hatNur(wert, ['zeile', 'spalte', 'laenge', 'breite'])) return false;
  const { zeile, spalte, laenge, breite } = wert;
  if (!istZahl(zeile, 1, zeilen) || !istZahl(spalte, 1, spalten)) return false;
  if (!istZahl(laenge, 1, zeilen) || !istZahl(breite, 1, spalten)) return false;
  return zeile - 1 + laenge <= zeilen && spalte - 1 + breite <= spalten;
}

function istKistenzeile(wert: unknown): wert is BeladungKistenzeile {
  return (
    istObjekt(wert) &&
    hatNur(wert, ['kisteId', 'anzahl']) &&
    istText(wert['kisteId']) &&
    UUID.test(wert['kisteId']) &&
    istZahl(wert['anzahl'], 1, BELADUNG_GRENZEN.anzahlMax)
  );
}

function istWagen(wert: unknown, spalten: number, zeilen: number): wert is BeladungWagen {
  if (!istObjekt(wert) || !hatNur(wert, ['id', 'name', 'untertitel', 'platz', 'kisten'])) {
    return false;
  }
  if (!istText(wert['id']) || !UUID.test(wert['id'])) return false;
  const name = wert['name'];
  if (!istText(name) || name.trim() === '' || name.length > BELADUNG_GRENZEN.wagenName)
    return false;
  const untertitel = wert['untertitel'];
  if (!istText(untertitel) || untertitel.length > BELADUNG_GRENZEN.wagenName) return false;
  if (wert['platz'] !== null && !istBeladungPlatz(wert['platz'], spalten, zeilen)) return false;
  const kisten = wert['kisten'];
  if (!Array.isArray(kisten) || kisten.length > BELADUNG_GRENZEN.kistenzeilenJeWagen) return false;
  if (!kisten.every(istKistenzeile)) return false;
  // Eine Kiste kommt je Wagen nur einmal vor.
  return new Set(kisten.map((k) => k.kisteId.toLowerCase())).size === kisten.length;
}

/** Belegen zwei Wagen denselben Stellplatz? Wagen ohne Platz belegen nichts. */
export function platzUeberschneidung(wagen: readonly BeladungWagen[]): boolean {
  return ueberschneidungen(wagen).length > 0;
}

/** Paare von Wagen-Ids, die sich einen Stellplatz teilen (für die Warnung in der Oberfläche). */
export function ueberschneidungen(wagen: readonly BeladungWagen[]): [string, string][] {
  const belegt = new Map<string, string>();
  const paare = new Map<string, [string, string]>();
  for (const w of wagen) {
    if (!w.platz) continue;
    for (let zeile = w.platz.zeile; zeile < w.platz.zeile + w.platz.laenge; zeile++) {
      for (let spalte = w.platz.spalte; spalte < w.platz.spalte + w.platz.breite; spalte++) {
        const schluessel = `${zeile}/${spalte}`;
        const vorher = belegt.get(schluessel);
        if (vorher && vorher !== w.id) paare.set(`${vorher}|${w.id}`, [vorher, w.id]);
        else belegt.set(schluessel, w.id);
      }
    }
  }
  return [...paare.values()];
}

export function istBeladungInhalt(wert: unknown): wert is BeladungInhalt {
  if (!istObjekt(wert) || !hatNur(wert, ['ladeflaeche', 'wagen'])) return false;
  const flaeche = wert['ladeflaeche'];
  if (!istObjekt(flaeche) || !hatNur(flaeche, ['spalten', 'zeilen'])) return false;
  const { spalten, zeilen } = flaeche;
  if (!istZahl(spalten, 1, BELADUNG_GRENZEN.spaltenMax)) return false;
  if (!istZahl(zeilen, 1, BELADUNG_GRENZEN.zeilenMax)) return false;
  const wagen = wert['wagen'];
  if (!Array.isArray(wagen) || wagen.length > BELADUNG_GRENZEN.wagen) return false;
  if (!wagen.every((w) => istWagen(w, spalten, zeilen))) return false;
  const typisiert = wagen as BeladungWagen[];
  if (new Set(typisiert.map((w) => w.id.toLowerCase())).size !== typisiert.length) return false;
  return !platzUeberschneidung(typisiert);
}

export function istBeladung(wert: unknown): wert is Beladung {
  if (!istObjekt(wert) || !hatNur(wert, ['id', 'titel', 'inhalt', 'fahrzeugIds'])) return false;
  if (!istText(wert['id']) || !UUID.test(wert['id'])) return false;
  const titel = wert['titel'];
  if (!istText(titel) || titel.trim() === '' || titel.length > BELADUNG_GRENZEN.titel) return false;
  if (!istBeladungInhalt(wert['inhalt'])) return false;
  const fahrzeuge = wert['fahrzeugIds'];
  return (
    Array.isArray(fahrzeuge) &&
    fahrzeuge.length <= BELADUNG_GRENZEN.fahrzeuge &&
    fahrzeuge.every((f) => istText(f) && UUID.test(f)) &&
    new Set(fahrzeuge.map((f: string) => f.toLowerCase())).size === fahrzeuge.length
  );
}

export function istGespeicherteBeladung(wert: unknown): wert is GespeicherteBeladung {
  if (!istObjekt(wert)) return false;
  const { version, wagen, kisten, geaendertAm, geaendertVon, ...rest } = wert;
  return (
    istZahl(version, 1, Number.MAX_SAFE_INTEGER) &&
    istZahl(wagen, 0, BELADUNG_GRENZEN.wagen) &&
    istZahl(kisten, 0, Number.MAX_SAFE_INTEGER) &&
    istText(geaendertAm) &&
    istText(geaendertVon) &&
    istBeladung(rest)
  );
}
