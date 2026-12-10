import { describe, expect, it } from 'vitest';
import { BeladungInhalt } from '../models/beladung.model';
import { leiteZettelAb, ZettelDaten } from './beladung-zettel';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const GESCHIRR = id(101);
const TOPF = id(102);
const LEER = id(103);

const daten: ZettelDaten = {
  artikel: new Map([
    [id(11), { name: 'Teller', einheit: 'Stück' }],
    [id(12), { name: 'Salz', einheit: 'Packung' }],
  ]),
  lager: new Map([[id(1), { name: 'Küchenlager' }]]),
  kisten: new Map([
    [
      GESCHIRR,
      {
        name: 'Geschirrkiste',
        lagerId: id(1),
        inhalt: [
          { artikelId: id(11), menge: 12, bemerkung: '' },
          { artikelId: id(12), menge: 2, bemerkung: 'fein' },
        ],
      },
    ],
    [
      TOPF,
      {
        name: 'Topfkiste',
        lagerId: null,
        inhalt: [{ artikelId: id(11), menge: 1, bemerkung: '' }],
      },
    ],
    [LEER, { name: 'Leere Kiste', lagerId: null, inhalt: [] }],
  ]),
};

const inhalt: BeladungInhalt = {
  ladeflaeche: { spalten: 2, zeilen: 3 },
  faecher: [],
  wagen: [
    {
      id: id(301),
      name: 'Küche',
      untertitel: '',
      material: [],
      platz: { zeile: 1, spalte: 1, laenge: 1, breite: 1 },
      kisten: [
        { kisteId: GESCHIRR, anzahl: 3 },
        { kisteId: TOPF, anzahl: 1 },
      ],
    },
    {
      id: id(302),
      name: 'Zelt',
      untertitel: 'Licht',
      material: [],
      platz: null,
      kisten: [
        { kisteId: LEER, anzahl: 1 },
        { kisteId: id(999), anzahl: 1 },
      ],
    },
  ],
};
const beladung = { titel: '72 GW BT02', inhalt };
const alle = { lkw: true, wagen: true, kisten: true };

describe('Zettel ableiten', () => {
  it('liefert die Reihenfolge LKW, Wagen, Kisten (je physischer Kiste ein Zettel)', () => {
    const zettel = leiteZettelAb(beladung, daten, { stand: '2026-12-01', arten: alle });
    expect(zettel.map((z) => z.art)).toEqual([
      'lkw',
      'wagen',
      'wagen',
      'kiste',
      'kiste',
      'kiste', // Geschirrkiste × 3
      'kiste', // Topfkiste
      'kiste',
      'kiste', // Leere Kiste und fehlende Kiste
    ]);
  });

  it('der LKW-Zettel nennt nur Wagen mit Kistenzahl', () => {
    const [lkw] = leiteZettelAb(beladung, daten, {
      stand: '2026-12-01',
      arten: alle,
      fahrzeug: { funkrufname: 'GW Tech 01', kennzeichen: 'BI-JU 7202' },
    });
    expect(lkw).toMatchObject({
      art: 'lkw',
      titel: '72 GW BT02',
      kistenGesamt: 6,
      fahrzeug: 'Funkrufname GW Tech 01, Kennzeichen BI-JU 7202',
    });
    expect(lkw.art === 'lkw' && lkw.wagen).toEqual([
      { nummer: 1, name: 'Küche', kisten: 4 },
      { nummer: 2, name: 'Zelt', kisten: 2 },
    ]);
  });

  it('der Wagen-Zettel nennt nur Kisten, den berechneten Platz und die Nummer', () => {
    const zettel = leiteZettelAb(beladung, daten, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: true, kisten: false },
    });
    expect(zettel[0]).toMatchObject({
      art: 'wagen',
      nummer: 1,
      anzahlWagen: 2,
      platzText: 'vorn, links',
      kistenGesamt: 4,
    });
    expect(zettel[0].art === 'wagen' && zettel[0].kisten).toEqual([
      { anzahl: 3, name: 'Geschirrkiste' },
      { anzahl: 1, name: 'Topfkiste' },
    ]);
    expect(zettel[1]).toMatchObject({ nummer: 2, platzText: null });
  });

  it('der Kisten-Zettel nennt nur den Inhalt mit Pfad, Lager und Hinweis bei leerer Kiste', () => {
    const zettel = leiteZettelAb(beladung, daten, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: false, kisten: true },
    });
    expect(zettel[0]).toMatchObject({
      art: 'kiste',
      pfad: '72 GW BT02 › Wagen 1, Küche',
      titel: 'Geschirrkiste',
      heimatlager: 'Küchenlager',
      zeilen: ['12× Teller', '2 Packung Salz (fein)'],
    });
    const leer = zettel.find((z) => z.art === 'kiste' && z.titel === 'Leere Kiste');
    expect(leer).toMatchObject({ zeilen: ['Kein Soll-Inhalt hinterlegt'], ohneInhalt: true });
    expect(zettel.some((z) => z.art === 'kiste' && z.titel === '(Kiste fehlt)')).toBe(true);
  });

  it('beschränkt Wagen- und Kisten-Zettel auf die gewählten Wagen, der LKW-Zettel bleibt vollständig', () => {
    const zettel = leiteZettelAb(beladung, daten, {
      stand: '2026-12-01',
      arten: alle,
      wagenIds: [id(302)],
    });
    expect(zettel.filter((z) => z.art === 'wagen')).toHaveLength(1);
    expect(zettel.filter((z) => z.art === 'kiste')).toHaveLength(2);
    expect(zettel[0].art === 'lkw' && zettel[0].wagen).toHaveLength(2);
  });

  it('liefert nichts, wenn keine Art gewählt ist', () => {
    expect(
      leiteZettelAb(beladung, daten, {
        stand: 'x',
        arten: { lkw: false, wagen: false, kisten: false },
      }),
    ).toEqual([]);
  });
});

describe('Zettel: einzelnes Material', () => {
  const mitMaterial: ZettelDaten = daten;
  const inhaltMitMaterial: BeladungInhalt = {
    ladeflaeche: { spalten: 1, zeilen: 1 },
    faecher: [],
    wagen: [
      {
        id: id(301),
        name: 'Küche',
        untertitel: '',
        platz: null,
        kisten: [{ kisteId: GESCHIRR, anzahl: 1 }],
        material: [
          { art: 'artikel', id: id(701), artikelId: id(11), menge: 12, bemerkung: 'fein' },
          { art: 'artikel', id: id(702), artikelId: id(12), menge: 2.5, bemerkung: '' },
          {
            art: 'frei',
            id: id(801),
            name: 'Gaffa-Tape',
            einheit: 'Rolle',
            menge: 1,
            bemerkung: '',
          },
          { art: 'artikel', id: id(703), artikelId: id(999), menge: 1, bemerkung: '' },
        ],
      },
    ],
  };

  it('listet das Material unter den Kisten auf dem Wagen-Zettel, mit Einheit und Bemerkung', () => {
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt: inhaltMitMaterial }, mitMaterial, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: true, kisten: false },
    });
    const wagen = zettel[0];
    expect(wagen.art === 'wagen' && wagen.kisten).toEqual([{ anzahl: 1, name: 'Geschirrkiste' }]);
    expect(wagen.art === 'wagen' && wagen.material).toEqual([
      { menge: '12', name: 'Teller', zusatz: '(fein)' },
      { menge: '2,5', name: 'Salz', zusatz: 'Packung' },
      { menge: '1', name: 'Gaffa-Tape', zusatz: 'Rolle' },
      { menge: '1', name: '(Artikel fehlt)', zusatz: '' },
    ]);
  });

  it('der LKW- und der Kisten-Zettel nennen das lose Material nicht', () => {
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt: inhaltMitMaterial }, mitMaterial, {
      stand: '2026-12-01',
      arten: { lkw: true, wagen: false, kisten: true },
    });
    const [lkw, kiste] = zettel;
    // Der LKW-Zettel nennt nur Wagen (mit Kistenzahl), der Kisten-Zettel nur den Inhalt der Kiste.
    expect(JSON.stringify(lkw.art === 'lkw' ? lkw.wagen : null)).not.toContain('Gaffa-Tape');
    expect(JSON.stringify(kiste)).not.toContain('Gaffa-Tape');
    expect(zettel[0].art === 'lkw' && zettel[0].kistenGesamt).toBe(1);
  });
});

describe('Fach-Zettel', () => {
  it('leitet je Fach einen Zettel und je Kiste im Fach einen Kistenzettel ab; der LKW-Zettel nennt die Fächer', () => {
    const daten: ZettelDaten = {
      artikel: new Map(),
      lager: new Map(),
      kisten: new Map([
        [
          '00000000-0000-4000-8000-000000000101',
          { name: 'Gewürzkiste', lagerId: null, inhalt: [] },
        ],
      ]),
    };
    const inhalt = {
      ladeflaeche: { spalten: 1, zeilen: 1 },
      wagen: [],
      faecher: [
        {
          id: '00000000-0000-4000-8000-000000000501',
          name: 'Werkzeug',
          untertitel: '',
          kisten: [{ kisteId: '00000000-0000-4000-8000-000000000101', anzahl: 2 }],
          material: [],
        },
      ],
    };
    const zettel = leiteZettelAb({ titel: 'GW', inhalt }, daten, {
      stand: '2026-12-01',
      arten: { lkw: true, wagen: true, faecher: true, kisten: true },
    });
    expect(zettel.map((z) => z.art)).toEqual(['lkw', 'fach', 'kiste', 'kiste']);
    expect(zettel[0]).toMatchObject({
      faecher: [{ nummer: 1, name: 'Werkzeug', kisten: 2 }],
      kistenGesamt: 2,
    });
    expect(zettel[2]).toMatchObject({ pfad: 'GW › Fach 1, Werkzeug', titel: 'Gewürzkiste' });
    const ohne = leiteZettelAb({ titel: 'GW', inhalt }, daten, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: false, faecher: false, kisten: false },
    });
    expect(ohne).toEqual([]);
  });
});
