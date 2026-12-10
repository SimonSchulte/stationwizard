import { FREI_EINHEIT_MAX } from './einsatzplanung-aufbau-pruefung';
import { hatNurFelder, istText0bis, istUuid } from './einsatzplanung-pruefung';
import { BEMERKUNG_MAX, bereinigterName, istMenge, NAME_MAX } from './einsatzplanung-stammdaten';
import { istNichtleererText, istObjekt } from './json-lesen';

/**
 * Prüfung der Beladung (Konzept `docs/konzept-beladung.md`, Abschnitte 3 und 4): unbekannte Felder
 * werden abgelehnt, Ids im Inhalt sind eindeutig, der Platz eines Wagens liegt im Raster und zwei Wagen
 * belegen nie denselben Platz. Das Frontend prüft dieselben Formen (`beladung-pruefung.ts`); beide
 * Fassungen sind gemeinsam zu ändern. Jede Funktion liefert den geprüften Wert oder `null`.
 */

export const BELADUNG_KOERPER_GRENZE = 512 * 1024;
export const MAX_BELADUNGEN = 50;
export const MAX_WAGEN = 30;
export const MAX_FAECHER = 30;
export const MAX_KISTENZEILEN_JE_WAGEN = 50;
export const MAX_MATERIAL_JE_WAGEN = 60;
export const MAX_RASTER_SPALTEN = 4;
export const MAX_RASTER_ZEILEN = 8;
export const WAGEN_NAME_MAX = 60;
export const MAX_FAHRZEUGE_JE_BELADUNG = 20;
export const MAX_ANZAHL = 99;

export interface BeladungPlatz {
  zeile: number;
  spalte: number;
  laenge: number;
  breite: number;
}

export interface BeladungKistenzeile {
  kisteId: string;
  anzahl: number;
}

/** Einzelnes Material auf einem Wagen: Katalogartikel (je Wagen einmal) oder freier Artikel. */
export interface BeladungMaterialArtikel {
  art: 'artikel';
  id: string;
  artikelId: string;
  menge: number;
  bemerkung: string;
}

export interface BeladungMaterialFrei {
  art: 'frei';
  id: string;
  name: string;
  einheit: string;
  menge: number;
  bemerkung: string;
}

export type BeladungMaterial = BeladungMaterialArtikel | BeladungMaterialFrei;

/** Fach des Fahrzeugs: wie ein Wagen mit Kisten und Material, aber ohne Platz im Raster. */
export interface BeladungFach {
  id: string;
  name: string;
  untertitel: string;
  kisten: BeladungKistenzeile[];
  material: BeladungMaterial[];
}

export interface BeladungWagen {
  id: string;
  name: string;
  untertitel: string;
  platz: BeladungPlatz | null;
  kisten: BeladungKistenzeile[];
  material: BeladungMaterial[];
}

export interface BeladungInhalt {
  ladeflaeche: { spalten: number; zeilen: number };
  wagen: BeladungWagen[];
  faecher: BeladungFach[];
}

/** Liest gespeicherten Inhalt; Bestand ohne `faecher` gilt als ohne Fächer. */
export function leseBeladungInhalt(text: string): BeladungInhalt {
  const inhalt = JSON.parse(text) as Omit<BeladungInhalt, 'faecher'> & { faecher?: BeladungFach[] };
  return { ladeflaeche: inhalt.ladeflaeche, wagen: inhalt.wagen, faecher: inhalt.faecher ?? [] };
}

export interface BeladungEingabe {
  id: string;
  titel: string;
  inhalt: BeladungInhalt;
  fahrzeugIds: string[];
}

function istGanzeZahl(wert: unknown, min: number, max: number): wert is number {
  return typeof wert === 'number' && Number.isInteger(wert) && wert >= min && wert <= max;
}

function pruefePlatz(wert: unknown, spalten: number, zeilen: number): BeladungPlatz | null {
  if (!istObjekt(wert) || !hatNurFelder(wert, ['zeile', 'spalte', 'laenge', 'breite'])) return null;
  const { zeile, spalte, laenge, breite } = wert;
  if (!istGanzeZahl(zeile, 1, zeilen) || !istGanzeZahl(spalte, 1, spalten)) return null;
  if (!istGanzeZahl(laenge, 1, zeilen) || !istGanzeZahl(breite, 1, spalten)) return null;
  if (zeile - 1 + laenge > zeilen || spalte - 1 + breite > spalten) return null;
  return { zeile, spalte, laenge, breite };
}

function pruefeKistenzeilen(wert: unknown): BeladungKistenzeile[] | null {
  if (!Array.isArray(wert) || wert.length > MAX_KISTENZEILEN_JE_WAGEN) return null;
  const gesehen = new Set<string>();
  const zeilen: BeladungKistenzeile[] = [];
  for (const eintrag of wert) {
    if (!istObjekt(eintrag) || !hatNurFelder(eintrag, ['kisteId', 'anzahl'])) return null;
    const kisteId = eintrag['kisteId'];
    if (!istUuid(kisteId) || !istGanzeZahl(eintrag['anzahl'], 1, MAX_ANZAHL)) return null;
    const schluessel = kisteId.toLowerCase();
    // Eine Kiste kommt je Wagen nur einmal vor; gleiche Kisten werden über die Anzahl gezählt.
    if (gesehen.has(schluessel)) return null;
    gesehen.add(schluessel);
    zeilen.push({ kisteId: schluessel, anzahl: eintrag['anzahl'] });
  }
  return zeilen;
}

function pruefeMaterial(wert: unknown, ids: Set<string>): BeladungMaterial[] | null {
  if (!Array.isArray(wert) || wert.length > MAX_MATERIAL_JE_WAGEN) return null;
  const artikel = new Set<string>();
  const zeilen: BeladungMaterial[] = [];
  for (const eintrag of wert) {
    if (!istObjekt(eintrag)) return null;
    const id = eintrag['id'];
    if (!istUuid(id) || ids.has(id.toLowerCase())) return null;
    ids.add(id.toLowerCase());
    if (!istMenge(eintrag['menge']) || !istText0bis(eintrag['bemerkung'], BEMERKUNG_MAX))
      return null;
    const menge = eintrag['menge'];
    const bemerkung = (eintrag['bemerkung'] as string).trim();
    if (eintrag['art'] === 'artikel') {
      if (!hatNurFelder(eintrag, ['art', 'id', 'artikelId', 'menge', 'bemerkung'])) return null;
      const artikelId = eintrag['artikelId'];
      // Ein Katalogartikel steht je Wagen einmal; weitere Mengen zählt man in der Menge.
      if (!istUuid(artikelId) || artikel.has(artikelId.toLowerCase())) return null;
      artikel.add(artikelId.toLowerCase());
      // Schlüsselfolge fest: der Löschschutz sucht `"artikelId":"<id>"` im kompakten JSON.
      zeilen.push({
        art: 'artikel',
        id: id.toLowerCase(),
        artikelId: artikelId.toLowerCase(),
        menge,
        bemerkung,
      });
    } else if (eintrag['art'] === 'frei') {
      if (!hatNurFelder(eintrag, ['art', 'id', 'name', 'einheit', 'menge', 'bemerkung']))
        return null;
      const name = eintrag['name'];
      if (!istNichtleererText(name)) return null;
      const bereinigt = bereinigterName(name);
      if (bereinigt === '' || bereinigt.length > NAME_MAX) return null;
      if (!istText0bis(eintrag['einheit'], FREI_EINHEIT_MAX)) return null;
      zeilen.push({
        art: 'frei',
        id: id.toLowerCase(),
        name: bereinigt,
        einheit: (eintrag['einheit'] as string).trim(),
        menge,
        bemerkung,
      });
    } else {
      return null;
    }
  }
  return zeilen;
}

/** Belegen zwei Wagen denselben Stellplatz? Wagen ohne Platz belegen nichts. */
export function platzUeberschneidung(wagen: readonly BeladungWagen[]): boolean {
  const belegt = new Set<string>();
  for (const w of wagen) {
    if (!w.platz) continue;
    for (let zeile = w.platz.zeile; zeile < w.platz.zeile + w.platz.laenge; zeile++) {
      for (let spalte = w.platz.spalte; spalte < w.platz.spalte + w.platz.breite; spalte++) {
        const schluessel = `${zeile}/${spalte}`;
        if (belegt.has(schluessel)) return true;
        belegt.add(schluessel);
      }
    }
  }
  return false;
}

export function pruefeBeladungInhalt(wert: unknown): BeladungInhalt | null {
  if (!istObjekt(wert) || !hatNurFelder(wert, ['ladeflaeche', 'wagen', 'faecher'])) return null;
  const flaeche = wert['ladeflaeche'];
  if (!istObjekt(flaeche) || !hatNurFelder(flaeche, ['spalten', 'zeilen'])) return null;
  const { spalten, zeilen } = flaeche;
  if (
    !istGanzeZahl(spalten, 1, MAX_RASTER_SPALTEN) ||
    !istGanzeZahl(zeilen, 1, MAX_RASTER_ZEILEN)
  ) {
    return null;
  }
  const rohWagen = wert['wagen'];
  if (!Array.isArray(rohWagen) || rohWagen.length > MAX_WAGEN) return null;
  const ids = new Set<string>();
  const wagen: BeladungWagen[] = [];
  for (const eintrag of rohWagen) {
    if (
      !istObjekt(eintrag) ||
      !hatNurFelder(eintrag, ['id', 'name', 'untertitel', 'platz', 'kisten', 'material'])
    ) {
      return null;
    }
    const id = eintrag['id'];
    if (!istUuid(id) || ids.has(id.toLowerCase())) return null;
    ids.add(id.toLowerCase());
    const name = eintrag['name'];
    if (!istNichtleererText(name)) return null;
    const bereinigt = bereinigterName(name);
    if (bereinigt === '' || bereinigt.length > WAGEN_NAME_MAX) return null;
    const untertitel = eintrag['untertitel'];
    if (!istText0bis(untertitel, WAGEN_NAME_MAX)) return null;
    const platz = eintrag['platz'] === null ? null : pruefePlatz(eintrag['platz'], spalten, zeilen);
    if (eintrag['platz'] !== null && platz === null) return null;
    const kisten = pruefeKistenzeilen(eintrag['kisten']);
    if (!kisten) return null;
    const material = pruefeMaterial(eintrag['material'], ids);
    if (!material) return null;
    wagen.push({
      id: id.toLowerCase(),
      name: bereinigt,
      untertitel: untertitel.trim(),
      platz,
      kisten,
      material,
    });
  }
  if (platzUeberschneidung(wagen)) return null;
  // Fächer sind neu; fehlt die Liste (älterer Client), gilt sie als leer.
  const rohFaecher = wert['faecher'] === undefined ? [] : wert['faecher'];
  if (!Array.isArray(rohFaecher) || rohFaecher.length > MAX_FAECHER) return null;
  const faecher: BeladungFach[] = [];
  for (const eintrag of rohFaecher) {
    if (
      !istObjekt(eintrag) ||
      !hatNurFelder(eintrag, ['id', 'name', 'untertitel', 'kisten', 'material'])
    )
      return null;
    const id = eintrag['id'];
    if (!istUuid(id) || ids.has(id.toLowerCase())) return null;
    ids.add(id.toLowerCase());
    const name = eintrag['name'];
    if (!istNichtleererText(name)) return null;
    const bereinigt = bereinigterName(name);
    if (bereinigt === '' || bereinigt.length > WAGEN_NAME_MAX) return null;
    const untertitel = eintrag['untertitel'];
    if (!istText0bis(untertitel, WAGEN_NAME_MAX)) return null;
    const kisten = pruefeKistenzeilen(eintrag['kisten']);
    if (!kisten) return null;
    const material = pruefeMaterial(eintrag['material'], ids);
    if (!material) return null;
    faecher.push({
      id: id.toLowerCase(),
      name: bereinigt,
      untertitel: untertitel.trim(),
      kisten,
      material,
    });
  }
  // Schlüsselfolge fest: der Löschschutz sucht `"kisteId":"<id>"` im kompakten JSON.
  return { ladeflaeche: { spalten, zeilen }, wagen, faecher };
}

export function pruefeBeladung(wert: unknown): BeladungEingabe | null {
  if (!istObjekt(wert) || !hatNurFelder(wert, ['id', 'titel', 'inhalt', 'fahrzeugIds']))
    return null;
  const id = wert['id'];
  if (!istUuid(id)) return null;
  const titel = wert['titel'];
  if (!istNichtleererText(titel)) return null;
  const bereinigt = bereinigterName(titel);
  if (bereinigt === '' || bereinigt.length > NAME_MAX) return null;
  const inhalt = pruefeBeladungInhalt(wert['inhalt']);
  if (!inhalt) return null;
  const rohFahrzeuge = wert['fahrzeugIds'];
  if (!Array.isArray(rohFahrzeuge) || rohFahrzeuge.length > MAX_FAHRZEUGE_JE_BELADUNG) return null;
  const fahrzeugIds: string[] = [];
  for (const fahrzeug of rohFahrzeuge) {
    if (!istUuid(fahrzeug)) return null;
    const schluessel = fahrzeug.toLowerCase();
    if (fahrzeugIds.includes(schluessel)) return null;
    fahrzeugIds.push(schluessel);
  }
  return { id: id.toLowerCase(), titel: bereinigt, inhalt, fahrzeugIds };
}

/** Kennzahlen, die ausschließlich der Worker setzt: Zahl der Wagen und Summe der Kisten (Fächer zählen mit). */
export function zaehleBeladung(inhalt: BeladungInhalt): { wagen: number; kisten: number } {
  return {
    wagen: inhalt.wagen.length,
    kisten: [...inhalt.wagen, ...inhalt.faecher].reduce(
      (summe, w) => summe + w.kisten.reduce((s, k) => s + k.anzahl, 0),
      0,
    ),
  };
}

/** Alle Katalogartikel, auf die loses Material der Wagen verweist, ohne Wiederholung. */
export function sammleArtikelIds(inhalt: BeladungInhalt): string[] {
  return [
    ...new Set(
      [...inhalt.wagen, ...inhalt.faecher].flatMap((w) =>
        w.material.flatMap((m) => (m.art === 'artikel' ? [m.artikelId] : [])),
      ),
    ),
  ];
}

/** Alle Kisten-Ids, auf die der Inhalt verweist, ohne Wiederholung. */
export function sammleKistenIds(inhalt: BeladungInhalt): string[] {
  return [
    ...new Set([...inhalt.wagen, ...inhalt.faecher].flatMap((w) => w.kisten.map((k) => k.kisteId))),
  ];
}
