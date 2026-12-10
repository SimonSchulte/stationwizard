import { describe, expect, it } from 'vitest';
import { BELADUNG_GRENZEN, BeladungInhalt, LEERE_BELADUNG_INHALT } from '../models/beladung.model';
import {
  fachAendern,
  fachEntfernen,
  fachHinzufuegen,
  fachVerschieben,
  flaecheSetzen,
  kisteAnzahlSetzen,
  kisteEntfernen,
  kisteHinzufuegen,
  materialAendern,
  materialArtikelHinzufuegen,
  materialEntfernen,
  materialFreiHinzufuegen,
  kistenSumme,
  pruefePlatzierung,
  wagenAendern,
  wagenAufPlatz,
  wagenEntfernen,
  wagenHinzufuegen,
  wagenPlatzSetzen,
  wagenVerschieben,
} from './beladung-bearbeiten';
import { istBeladungInhalt } from './beladung-pruefung';

const KISTE = '00000000-0000-4000-8000-000000000101';
const leer = (): BeladungInhalt => structuredClone(LEERE_BELADUNG_INHALT);

function mitZweiWagen() {
  let inhalt = wagenHinzufuegen(wagenHinzufuegen(leer(), 'Küche'), 'Zelt');
  return { inhalt, a: inhalt.wagen[0].id, b: inhalt.wagen[1].id };
}

describe('Beladung bearbeiten', () => {
  it('fügt Wagen mit Name hinzu und ignoriert leere Namen und die Grenze', () => {
    const inhalt = wagenHinzufuegen(leer(), '  Küche ');
    expect(inhalt.wagen).toHaveLength(1);
    expect(inhalt.wagen[0]).toMatchObject({ name: 'Küche', platz: null, kisten: [] });
    expect(wagenHinzufuegen(inhalt, '   ')).toBe(inhalt);
    let voll = leer();
    for (let i = 0; i < BELADUNG_GRENZEN.wagen; i++) voll = wagenHinzufuegen(voll, `W${i}`);
    expect(wagenHinzufuegen(voll, 'Zuviel')).toBe(voll);
  });

  it('ändert Name und Untertitel, ein leerer Name bleibt wirkungslos', () => {
    const { inhalt, a } = mitZweiWagen();
    expect(wagenAendern(inhalt, a, { name: 'Kochen', untertitel: 'Gas' }).wagen[0]).toMatchObject({
      name: 'Kochen',
      untertitel: 'Gas',
      material: [],
    });
    expect(wagenAendern(inhalt, a, { name: ' ' })).toBe(inhalt);
    expect(wagenAendern(inhalt, 'unbekannt', { name: 'X' })).toBe(inhalt);
  });

  it('setzt den Platz, klemmt ihn aufs Raster und nimmt ihn zurück', () => {
    const { inhalt, a } = mitZweiWagen();
    const gesetzt = wagenPlatzSetzen(inhalt, a, { zeile: 3, spalte: 2, laenge: 5, breite: 5 });
    expect(gesetzt.wagen[0].platz).toEqual({ zeile: 3, spalte: 2, laenge: 1, breite: 1 });
    expect(wagenPlatzSetzen(gesetzt, a, { zeile: 3, spalte: 2, laenge: 1, breite: 1 })).toBe(
      gesetzt,
    );
    expect(wagenPlatzSetzen(gesetzt, a, null).wagen[0].platz).toBeNull();
  });

  it('ändert die Fläche und schneidet Wagen ab', () => {
    const { inhalt, a } = mitZweiWagen();
    const platziert = wagenPlatzSetzen(inhalt, a, { zeile: 3, spalte: 2, laenge: 1, breite: 1 });
    const klein = flaecheSetzen(platziert, { spalten: 1, zeilen: 2 });
    expect(klein.wagen[0].platz).toEqual({ zeile: 2, spalte: 1, laenge: 1, breite: 1 });
    expect(flaecheSetzen(klein, { spalten: 1, zeilen: 2 })).toBe(klein);
    expect(flaecheSetzen(inhalt, { spalten: 99, zeilen: 99 }).ladeflaeche).toEqual({
      spalten: 4,
      zeilen: 8,
    });
  });

  it('entfernt und verschiebt Wagen; die Reihenfolge ist die Nummer', () => {
    const { inhalt, a, b } = mitZweiWagen();
    expect(wagenVerschieben(inhalt, a, 1).wagen.map((w) => w.id)).toEqual([b, a]);
    expect(wagenVerschieben(inhalt, a, -1)).toBe(inhalt);
    expect(wagenEntfernen(inhalt, a).wagen.map((w) => w.id)).toEqual([b]);
    expect(wagenEntfernen(inhalt, 'x')).toBe(inhalt);
  });

  it('zählt gleiche Kisten hoch statt sie zu verdoppeln und begrenzt die Anzahl', () => {
    const { inhalt, a } = mitZweiWagen();
    const einmal = kisteHinzufuegen(inhalt, a, KISTE);
    const zweimal = kisteHinzufuegen(einmal, a, KISTE);
    expect(zweimal.wagen[0].kisten).toEqual([{ kisteId: KISTE, anzahl: 2 }]);
    expect(kistenSumme(zweimal.wagen[0])).toBe(2);
    const voll = kisteAnzahlSetzen(zweimal, a, KISTE, 99);
    expect(kisteHinzufuegen(voll, a, KISTE)).toBe(voll);
    expect(kisteAnzahlSetzen(voll, a, KISTE, 0)).toBe(voll);
    expect(kisteAnzahlSetzen(voll, a, KISTE, 100)).toBe(voll);
  });

  it('entfernt eine Kiste vom Wagen', () => {
    const { inhalt, a } = mitZweiWagen();
    const mit = kisteHinzufuegen(inhalt, a, KISTE);
    expect(kisteEntfernen(mit, a, KISTE).wagen[0].kisten).toEqual([]);
    expect(kisteEntfernen(inhalt, a, KISTE)).toBe(inhalt);
  });

  it('liefert nach jeder Änderung einen gültigen Inhalt', () => {
    const { inhalt, a, b } = mitZweiWagen();
    let neu = wagenPlatzSetzen(inhalt, a, { zeile: 1, spalte: 1, laenge: 2, breite: 1 });
    neu = wagenPlatzSetzen(neu, b, { zeile: 1, spalte: 2, laenge: 1, breite: 1 });
    neu = kisteHinzufuegen(neu, a, KISTE);
    expect(istBeladungInhalt(neu)).toBe(true);
  });
});

describe('Einzelnes Material auf dem Wagen', () => {
  const ARTIKEL = '00000000-0000-4000-8000-000000000111';
  const ersterWagen = () => mitZweiWagen();

  it('legt einen Katalogartikel einmal an und zählt weitere Zugaben in die Menge', () => {
    const { inhalt, a } = ersterWagen();
    const einmal = materialArtikelHinzufuegen(inhalt, a, ARTIKEL);
    const zweimal = materialArtikelHinzufuegen(einmal, a, ARTIKEL);
    expect(zweimal.wagen[0].material).toHaveLength(1);
    expect(zweimal.wagen[0].material[0]).toMatchObject({
      art: 'artikel',
      artikelId: ARTIKEL,
      menge: 2,
      bemerkung: '',
    });
    expect(istBeladungInhalt(zweimal)).toBe(true);
  });

  it('legt freie Artikel an, bereinigt den Namen und lehnt leere Namen ab', () => {
    const { inhalt, a } = ersterWagen();
    const mit = materialFreiHinzufuegen(inhalt, a, '  Gaffa   Tape ');
    expect(mit.wagen[0].material[0]).toMatchObject({
      art: 'frei',
      name: 'Gaffa Tape',
      einheit: '',
      menge: 1,
    });
    expect(materialFreiHinzufuegen(inhalt, a, '   ')).toBe(inhalt);
    // Freie Artikel dürfen mehrfach gleich heißen.
    expect(materialFreiHinzufuegen(mit, a, 'Gaffa Tape').wagen[0].material).toHaveLength(2);
  });

  it('ändert Menge, Bemerkung, Name und Einheit; Ungültiges bleibt wirkungslos', () => {
    const { inhalt, a } = ersterWagen();
    const mit = materialFreiHinzufuegen(materialArtikelHinzufuegen(inhalt, a, ARTIKEL), a, 'Tape');
    const [katalog, frei] = mit.wagen[0].material;
    const geaendert = materialAendern(mit, a, frei.id, {
      menge: 2.5,
      bemerkung: ' schwarz ',
      name: 'Gaffa',
      einheit: 'Rolle',
    });
    expect(geaendert.wagen[0].material[1]).toMatchObject({
      menge: 2.5,
      bemerkung: 'schwarz',
      name: 'Gaffa',
      einheit: 'Rolle',
    });
    expect(materialAendern(mit, a, frei.id, { menge: 0 })).toBe(mit);
    expect(materialAendern(mit, a, frei.id, { menge: 1.2345 })).toBe(mit);
    expect(materialAendern(mit, a, frei.id, { name: '  ' })).toBe(mit);
    expect(materialAendern(mit, a, frei.id, { menge: 1 })).toBe(mit);
    expect(materialAendern(mit, a, 'unbekannt', { menge: 3 })).toBe(mit);
    // Ein Katalogartikel trägt Name und Einheit des Katalogs: Name und Einheit ändern nichts.
    expect(materialAendern(mit, a, katalog.id, { name: 'X', einheit: 'Y' })).toBe(mit);
    expect(materialAendern(mit, a, katalog.id, { menge: 4 }).wagen[0].material[0]).toMatchObject({
      menge: 4,
    });
  });

  it('entfernt Material und begrenzt die Zahl der Zeilen je Wagen', () => {
    const { inhalt, a } = ersterWagen();
    let voll = inhalt;
    for (let i = 0; i < BELADUNG_GRENZEN.materialJeWagen; i++)
      voll = materialFreiHinzufuegen(voll, a, `M${i}`);
    expect(materialFreiHinzufuegen(voll, a, 'Zuviel')).toBe(voll);
    expect(materialArtikelHinzufuegen(voll, a, ARTIKEL)).toBe(voll);
    const id = voll.wagen[0].material[0].id;
    expect(materialEntfernen(voll, a, id).wagen[0].material).toHaveLength(
      BELADUNG_GRENZEN.materialJeWagen - 1,
    );
    expect(materialEntfernen(voll, a, 'x')).toBe(voll);
  });
});

describe('Wagen auf einen Platz setzen (Drag and drop)', () => {
  function aufgebaut() {
    let inhalt = flaecheSetzen(
      wagenHinzufuegen(wagenHinzufuegen(wagenHinzufuegen(leer(), 'A'), 'B'), 'C'),
      { spalten: 2, zeilen: 3 },
    );
    const [a, b, c] = inhalt.wagen.map((w) => w.id);
    inhalt = wagenPlatzSetzen(inhalt, a, { zeile: 1, spalte: 1, laenge: 2, breite: 1 });
    inhalt = wagenPlatzSetzen(inhalt, b, { zeile: 1, spalte: 2, laenge: 1, breite: 1 });
    return { inhalt, a, b, c };
  }

  it('setzt einen Wagen ohne Platz auf einen freien Stellplatz', () => {
    const { inhalt, c } = aufgebaut();
    expect(pruefePlatzierung(inhalt, c, 3, 2)).toBe('ok');
    expect(wagenAufPlatz(inhalt, c, 3, 2).wagen[2].platz).toEqual({
      zeile: 3,
      spalte: 2,
      laenge: 1,
      breite: 1,
    });
  });

  it('behält die Größe eines Wagens beim Verschieben und zählt seinen alten Platz nicht als belegt', () => {
    const { inhalt, a } = aufgebaut();
    // Wagen A belegt (1,1) und (2,1); eine Zeile tiefer passt er, weil sein eigener alter Platz frei wird.
    expect(pruefePlatzierung(inhalt, a, 2, 1)).toBe('ok');
    expect(wagenAufPlatz(inhalt, a, 2, 1).wagen[0].platz).toEqual({
      zeile: 2,
      spalte: 1,
      laenge: 2,
      breite: 1,
    });
  });

  it('lehnt belegte und überstehende Ziele ab und lässt den Inhalt unverändert', () => {
    const { inhalt, a, b, c } = aufgebaut();
    expect(pruefePlatzierung(inhalt, c, 1, 2)).toBe('belegt');
    expect(pruefePlatzierung(inhalt, a, 3, 1)).toBe('ausserhalb'); // zwei Plätze lang
    expect(pruefePlatzierung(inhalt, b, 1, 3)).toBe('ausserhalb');
    expect(pruefePlatzierung(inhalt, 'x', 1, 1)).toBe('unbekannt');
    expect(wagenAufPlatz(inhalt, c, 1, 2)).toBe(inhalt);
    expect(wagenAufPlatz(inhalt, a, 3, 1)).toBe(inhalt);
  });

  it('liefert nach dem Setzen immer einen gültigen Inhalt', () => {
    const { inhalt, c } = aufgebaut();
    expect(istBeladungInhalt(wagenAufPlatz(inhalt, c, 3, 1))).toBe(true);
  });
});

describe('Fächer', () => {
  it('legt Fächer an, benennt, ordnet und entfernt sie', () => {
    let inhalt = fachHinzufuegen(fachHinzufuegen(leer(), 'Werkzeug'), 'Kabel');
    expect(inhalt.faecher.map((f) => f.name)).toEqual(['Werkzeug', 'Kabel']);
    const [a, b] = inhalt.faecher.map((f) => f.id);
    inhalt = fachVerschieben(inhalt, b, -1);
    expect(inhalt.faecher.map((f) => f.id)).toEqual([b, a]);
    inhalt = fachAendern(inhalt, a, { name: ' Schrauben ', untertitel: 'links' });
    expect(inhalt.faecher[1]).toMatchObject({ name: 'Schrauben', untertitel: 'links' });
    expect(fachAendern(inhalt, a, { name: '  ' })).toBe(inhalt);
    inhalt = fachEntfernen(inhalt, a);
    expect(inhalt.faecher).toHaveLength(1);
    expect(istBeladungInhalt(inhalt)).toBe(true);
  });

  it('Kisten und Material arbeiten auf einem Fach wie auf einem Wagen', () => {
    let inhalt = fachHinzufuegen(leer(), 'Werkzeug');
    const fach = inhalt.faecher[0].id;
    inhalt = kisteHinzufuegen(inhalt, fach, KISTE);
    inhalt = kisteAnzahlSetzen(inhalt, fach, KISTE, 3);
    inhalt = materialFreiHinzufuegen(inhalt, fach, 'Gaffa');
    expect(inhalt.faecher[0].kisten).toEqual([{ kisteId: KISTE, anzahl: 3 }]);
    expect(inhalt.faecher[0].material).toHaveLength(1);
    expect(kistenSumme(inhalt.faecher[0])).toBe(3);
    expect(istBeladungInhalt(inhalt)).toBe(true);
    inhalt = kisteEntfernen(inhalt, fach, KISTE);
    expect(inhalt.faecher[0].kisten).toEqual([]);
  });

  it('beachtet die Grenze für Fächer', () => {
    let inhalt = leer();
    for (let i = 0; i < BELADUNG_GRENZEN.faecher + 2; i++)
      inhalt = fachHinzufuegen(inhalt, `F${i}`);
    expect(inhalt.faecher).toHaveLength(BELADUNG_GRENZEN.faecher);
  });
});
