import { describe, expect, it } from 'vitest';
import { BeladungInhalt, BeladungWagen } from '../models/beladung.model';
import {
  istBeladung,
  istBeladungInhalt,
  istGespeicherteBeladung,
  platzUeberschneidung,
  ueberschneidungen,
} from './beladung-pruefung';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function wagen(n: number, zusatz: Partial<BeladungWagen> = {}): BeladungWagen {
  return {
    id: id(n),
    name: `Wagen ${n}`,
    untertitel: '',
    platz: { zeile: n, spalte: 1, laenge: 1, breite: 1 },
    kisten: [{ kisteId: id(100), anzahl: 2 }],
    ...zusatz,
  };
}

function inhalt(...w: BeladungWagen[]): BeladungInhalt {
  return { ladeflaeche: { spalten: 2, zeilen: 3 }, wagen: w };
}

describe('Beladung prüfen', () => {
  it('nimmt eine gültige Beladung an', () => {
    expect(istBeladungInhalt(inhalt(wagen(1), wagen(2)))).toBe(true);
    expect(
      istBeladung({
        id: id(1),
        titel: '72 GW BT02',
        inhalt: inhalt(wagen(1)),
        fahrzeugIds: [id(9)],
      }),
    ).toBe(true);
  });

  it('lehnt ab: unbekannte Felder, Platz außerhalb, zu große Fläche, doppelte Kiste', () => {
    expect(istBeladungInhalt({ ...inhalt(wagen(1)), x: 1 })).toBe(false);
    expect(
      istBeladungInhalt(inhalt(wagen(1, { platz: { zeile: 1, spalte: 3, laenge: 1, breite: 1 } }))),
    ).toBe(false);
    expect(
      istBeladungInhalt(inhalt(wagen(1, { platz: { zeile: 3, spalte: 1, laenge: 2, breite: 1 } }))),
    ).toBe(false);
    expect(istBeladungInhalt({ ladeflaeche: { spalten: 5, zeilen: 1 }, wagen: [] })).toBe(false);
    expect(
      istBeladungInhalt(
        inhalt(
          wagen(1, {
            kisten: [
              { kisteId: id(100), anzahl: 1 },
              { kisteId: id(100), anzahl: 1 },
            ],
          }),
        ),
      ),
    ).toBe(false);
    expect(
      istBeladungInhalt(inhalt(wagen(1, { kisten: [{ kisteId: id(100), anzahl: 100 }] }))),
    ).toBe(false);
  });

  it('lehnt doppelte Wagen-Ids und leere Namen ab', () => {
    expect(istBeladungInhalt(inhalt(wagen(1), wagen(1, { platz: null })))).toBe(false);
    expect(istBeladungInhalt(inhalt(wagen(1, { name: '  ' })))).toBe(false);
  });

  it('lehnt Beladungen mit überschneidenden Wagen ab', () => {
    const gross = wagen(1, { platz: { zeile: 1, spalte: 1, laenge: 2, breite: 1 } });
    const darunter = wagen(2, { platz: { zeile: 2, spalte: 1, laenge: 1, breite: 1 } });
    expect(platzUeberschneidung([gross, darunter])).toBe(true);
    expect(ueberschneidungen([gross, darunter])).toEqual([[id(1), id(2)]]);
    expect(istBeladungInhalt(inhalt(gross, darunter))).toBe(false);
    expect(platzUeberschneidung([gross, wagen(2, { platz: null })])).toBe(false);
  });

  it('prüft die gespeicherte Form mit Kennzahlen und Version', () => {
    const basis = { id: id(1), titel: 'Typ', inhalt: inhalt(wagen(1)), fahrzeugIds: [] };
    const roh = { ...basis, version: 3, wagen: 1, kisten: 2, geaendertAm: 'x', geaendertVon: 'y' };
    expect(istGespeicherteBeladung(roh)).toBe(true);
    expect(istGespeicherteBeladung({ ...roh, version: 0 })).toBe(false);
    expect(istGespeicherteBeladung({ ...basis })).toBe(false);
  });

  it('lehnt doppelte oder zu viele Fahrzeuge ab', () => {
    const basis = { id: id(1), titel: 'Typ', inhalt: inhalt() };
    expect(istBeladung({ ...basis, fahrzeugIds: [id(9), id(9)] })).toBe(false);
    expect(
      istBeladung({ ...basis, fahrzeugIds: Array.from({ length: 21 }, (_, i) => id(50 + i)) }),
    ).toBe(false);
  });
});
