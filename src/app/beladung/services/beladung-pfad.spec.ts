import { describe, expect, it } from 'vitest';
import { BeladungInhalt } from '../models/beladung.model';
import {
  FEHLENDE_HERKUNFT,
  herkunftSchluessel,
  herkunftText,
  herkunftsZiele,
} from './beladung-pfad';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const inhalt: BeladungInhalt = {
  ladeflaeche: { spalten: 1, zeilen: 2 },
  faecher: [],
  wagen: [
    {
      id: id(301),
      name: 'Küche',
      untertitel: '',
      platz: null,
      kisten: [{ kisteId: id(101), anzahl: 2 }],
      material: [],
    },
    { id: id(302), name: 'Zelt', untertitel: '', platz: null, kisten: [], material: [] },
  ],
};
const beladungen = [
  { id: id(401), titel: '72 GW BT02', inhalt },
  { id: id(402), titel: '11 MTW', inhalt: { ...inhalt, wagen: [inhalt.wagen[1]] } },
];
const kistenName = (k: string) => (k === id(101) ? 'Geschirrkiste' : '(Kiste fehlt)');

describe('Pfad einer Herkunft', () => {
  it('listet je Beladung jeden Wagen und jede Kiste darauf, nach Titel und Wagennummer', () => {
    const ziele = herkunftsZiele(beladungen, kistenName);
    expect(ziele.map((z) => z.text)).toEqual([
      '11 MTW › Wagen 1, Zelt',
      '72 GW BT02 › Wagen 1, Küche',
      '72 GW BT02 › Wagen 1, Küche › Geschirrkiste',
      '72 GW BT02 › Wagen 2, Zelt',
    ]);
    expect(ziele[2].herkunft).toEqual({ beladungId: id(401), wagenId: id(301), kisteId: id(101) });
    expect(new Set(ziele.map((z) => z.schluessel)).size).toBe(ziele.length);
  });

  it('löst eine Herkunft zum Pfadtext auf', () => {
    expect(
      herkunftText(
        { beladungId: id(401), wagenId: id(302), kisteId: null },
        beladungen,
        kistenName,
      ),
    ).toBe('72 GW BT02 › Wagen 2, Zelt');
    expect(
      herkunftText(
        { beladungId: id(401), wagenId: id(301), kisteId: id(101) },
        beladungen,
        kistenName,
      ),
    ).toBe('72 GW BT02 › Wagen 1, Küche › Geschirrkiste');
  });

  it('liefert null, wenn Beladung, Wagen oder Kiste fehlen', () => {
    expect(
      herkunftText(
        { beladungId: id(999), wagenId: id(301), kisteId: null },
        beladungen,
        kistenName,
      ),
    ).toBeNull();
    expect(
      herkunftText(
        { beladungId: id(401), wagenId: id(999), kisteId: null },
        beladungen,
        kistenName,
      ),
    ).toBeNull();
    expect(
      herkunftText(
        { beladungId: id(401), wagenId: id(302), kisteId: id(101) },
        beladungen,
        kistenName,
      ),
    ).toBeNull();
    expect(FEHLENDE_HERKUNFT).toBe('(Herkunft fehlt)');
  });

  it('bildet einen stabilen Schlüssel auch ohne Kiste', () => {
    expect(herkunftSchluessel({ beladungId: 'b', wagenId: 'w', kisteId: null })).toBe('b/w/-');
    expect(herkunftSchluessel({ beladungId: 'b', wagenId: 'w', kisteId: 'k' })).toBe('b/w/k');
  });
});
