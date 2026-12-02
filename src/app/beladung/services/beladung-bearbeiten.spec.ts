import { describe, expect, it } from 'vitest';
import { BELADUNG_GRENZEN, BeladungInhalt, LEERE_BELADUNG_INHALT } from '../models/beladung.model';
import {
  flaecheSetzen,
  kisteAnzahlSetzen,
  kisteEntfernen,
  kisteHinzufuegen,
  kistenSumme,
  wagenAendern,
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
