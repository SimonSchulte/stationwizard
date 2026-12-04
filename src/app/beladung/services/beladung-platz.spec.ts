import { describe, expect, it } from 'vitest';
import { BeladungInhalt, BeladungWagen } from '../models/beladung.model';
import { klemmeAnRaster, planFelder, platzText, platzZahl } from './beladung-platz';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const wagen = (n: number, platz: BeladungWagen['platz']): BeladungWagen => ({
  id: id(n),
  name: `W${n}`,
  untertitel: '',
  material: [],
  platz,
  kisten: [],
});

describe('Platztext', () => {
  const drei = { spalten: 3, zeilen: 3 };
  it.each([
    [{ zeile: 1, spalte: 1, laenge: 1, breite: 1 }, 'vorn, links'],
    [{ zeile: 3, spalte: 3, laenge: 1, breite: 1 }, 'hinten, rechts'],
    [{ zeile: 2, spalte: 2, laenge: 1, breite: 1 }, 'Mitte, Mitte'],
    [{ zeile: 2, spalte: 3, laenge: 2, breite: 1 }, 'Mitte bis hinten, rechts'],
    [{ zeile: 1, spalte: 1, laenge: 3, breite: 1 }, 'ganze Länge, links'],
    [{ zeile: 1, spalte: 1, laenge: 1, breite: 3 }, 'vorn, ganze Breite'],
  ])('%j → %s', (platz, erwartet) => {
    expect(platzText(platz, drei)).toBe(erwartet);
  });

  it('nennt eine Achse mit nur einem Platz nicht', () => {
    expect(
      platzText({ zeile: 2, spalte: 1, laenge: 1, breite: 1 }, { spalten: 1, zeilen: 3 }),
    ).toBe('Mitte');
    expect(
      platzText({ zeile: 1, spalte: 1, laenge: 1, breite: 1 }, { spalten: 1, zeilen: 1 }),
    ).toBe('einziger Platz');
  });

  it('liefert ohne Platz null und nennt die Platzzahl nie im Text', () => {
    expect(platzText(null, drei)).toBeNull();
    expect(platzText({ zeile: 1, spalte: 1, laenge: 2, breite: 1 }, drei)).not.toMatch(/Plätze/);
    expect(platzZahl({ zeile: 1, spalte: 1, laenge: 2, breite: 2 })).toBe(4);
    expect(platzZahl(null)).toBe(0);
  });
});

describe('Raster', () => {
  const inhalt: BeladungInhalt = {
    ladeflaeche: { spalten: 3, zeilen: 3 },
    faecher: [],
    wagen: [wagen(1, { zeile: 2, spalte: 2, laenge: 2, breite: 2 }), wagen(2, null)],
  };

  it('klemmt Wagen auf ein kleineres Raster und lässt passende unverändert', () => {
    const klein = klemmeAnRaster(inhalt, { spalten: 2, zeilen: 2 });
    expect(klein.wagen[0].platz).toEqual({ zeile: 2, spalte: 2, laenge: 1, breite: 1 });
    expect(klein.wagen[1]).toBe(inhalt.wagen[1]);
    const gleich = klemmeAnRaster(inhalt, { spalten: 4, zeilen: 4 });
    expect(gleich.wagen[0]).toBe(inhalt.wagen[0]);
  });

  it('liefert ein Feld je Wagen mit Platz und je freiem Stellplatz', () => {
    const felder = planFelder({
      ladeflaeche: { spalten: 2, zeilen: 2 },
      faecher: [],
      wagen: [wagen(1, { zeile: 1, spalte: 1, laenge: 2, breite: 1 })],
    });
    expect(felder.filter((f) => f.wagenId !== null)).toHaveLength(1);
    expect(felder.filter((f) => f.wagenId === null).map((f) => `${f.zeile}/${f.spalte}`)).toEqual([
      '1/2',
      '2/2',
    ]);
    expect(felder[0]).toMatchObject({ nummer: 1, name: 'W1', laenge: 2 });
  });
});
