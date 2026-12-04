import { istGueltigeMenge } from '../../einsatz/services/stammdaten-pruefung';
import { istObjekt, istText } from '../../kern/text/pruefung';
import {
  BELADUNG_GRENZEN,
  Beladung,
  BeladungFach,
  BeladungInhalt,
  BeladungKistenzeile,
  BeladungMaterial,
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

function istMaterial(wert: unknown): wert is BeladungMaterial {
  if (!istObjekt(wert) || !istText(wert['id']) || !UUID.test(wert['id'])) return false;
  const menge = wert['menge'];
  const bemerkung = wert['bemerkung'];
  if (typeof menge !== 'number' || !istGueltigeMenge(menge)) return false;
  if (!istText(bemerkung) || bemerkung.length > BELADUNG_GRENZEN.materialBemerkung) return false;
  if (wert['art'] === 'artikel') {
    return (
      hatNur(wert, ['art', 'id', 'artikelId', 'menge', 'bemerkung']) &&
      istText(wert['artikelId']) &&
      UUID.test(wert['artikelId'])
    );
  }
  if (wert['art'] === 'frei') {
    const name = wert['name'];
    const einheit = wert['einheit'];
    return (
      hatNur(wert, ['art', 'id', 'name', 'einheit', 'menge', 'bemerkung']) &&
      istText(name) &&
      name.trim() !== '' &&
      name.length <= BELADUNG_GRENZEN.materialName &&
      istText(einheit) &&
      einheit.length <= BELADUNG_GRENZEN.materialEinheit
    );
  }
  return false;
}

function istFachOderWagen(wert: unknown, mitPlatz: boolean): wert is BeladungFach {
  if (
    !istObjekt(wert) ||
    !hatNur(
      wert,
      mitPlatz
        ? ['id', 'name', 'untertitel', 'platz', 'kisten', 'material']
        : ['id', 'name', 'untertitel', 'kisten', 'material'],
    )
  ) {
    return false;
  }
  if (!istText(wert['id']) || !UUID.test(wert['id'])) return false;
  const name = wert['name'];
  if (!istText(name) || name.trim() === '' || name.length > BELADUNG_GRENZEN.wagenName)
    return false;
  const untertitel = wert['untertitel'];
  if (!istText(untertitel) || untertitel.length > BELADUNG_GRENZEN.wagenName) return false;
  const kisten = wert['kisten'];
  if (!Array.isArray(kisten) || kisten.length > BELADUNG_GRENZEN.kistenzeilenJeWagen) return false;
  if (!kisten.every(istKistenzeile)) return false;
  // Eine Kiste kommt je Wagen nur einmal vor.
  if (new Set(kisten.map((k) => k.kisteId.toLowerCase())).size !== kisten.length) return false;
  const material = wert['material'];
  if (!Array.isArray(material) || material.length > BELADUNG_GRENZEN.materialJeWagen) return false;
  if (!material.every(istMaterial)) return false;
  // Ein Katalogartikel steht je Wagen einmal; weitere Mengen zählt man in der Menge.
  const artikel = material.flatMap((m: BeladungMaterial) =>
    m.art === 'artikel' ? [m.artikelId.toLowerCase()] : [],
  );
  return new Set(artikel).size === artikel.length;
}

function istWagen(wert: unknown, spalten: number, zeilen: number): wert is BeladungWagen {
  if (!istFachOderWagen(wert, true)) return false;
  const platz = (wert as unknown as Record<string, unknown>)['platz'];
  return platz === null || istBeladungPlatz(platz, spalten, zeilen);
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
  if (!istObjekt(wert) || !hatNur(wert, ['ladeflaeche', 'wagen', 'faecher'])) return false;
  const flaeche = wert['ladeflaeche'];
  if (!istObjekt(flaeche) || !hatNur(flaeche, ['spalten', 'zeilen'])) return false;
  const { spalten, zeilen } = flaeche;
  if (!istZahl(spalten, 1, BELADUNG_GRENZEN.spaltenMax)) return false;
  if (!istZahl(zeilen, 1, BELADUNG_GRENZEN.zeilenMax)) return false;
  const wagen = wert['wagen'];
  if (!Array.isArray(wagen) || wagen.length > BELADUNG_GRENZEN.wagen) return false;
  if (!wagen.every((w) => istWagen(w, spalten, zeilen))) return false;
  const typisiert = wagen as BeladungWagen[];
  const faecher = wert['faecher'];
  if (!Array.isArray(faecher) || faecher.length > BELADUNG_GRENZEN.faecher) return false;
  if (!faecher.every((f) => istFachOderWagen(f, false))) return false;
  // Alle Ids im Inhalt (Wagen, Fächer und Material) sind eindeutig, wie im Worker.
  const ids = [...typisiert, ...(faecher as BeladungFach[])].flatMap((w) =>
    [w.id, ...w.material.map((m) => m.id)].map((i) => i.toLowerCase()),
  );
  if (new Set(ids).size !== ids.length) return false;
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
