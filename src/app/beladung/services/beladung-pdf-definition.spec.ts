import { describe, expect, it } from 'vitest';
import { BeladungInhalt } from '../models/beladung.model';
import {
  baueBeladungsDefinition,
  beladungsSeiten,
  grundriss,
  liste,
} from './beladung-pdf-definition';
import { beladungDateiname } from './beladung-druck';
import { leiteZettelAb, ZettelDaten } from './beladung-zettel';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const KISTE = id(101);

const daten: ZettelDaten = {
  artikel: new Map([[id(11), { name: 'Teller', einheit: 'Stück' }]]),
  lager: new Map(),
  kisten: new Map([
    [
      KISTE,
      {
        name: 'Geschirrkiste',
        lagerId: null,
        inhalt: [{ artikelId: id(11), menge: 4, bemerkung: '' }],
      },
    ],
  ]),
};

function inhaltMit(wagenAnzahl: number): BeladungInhalt {
  return {
    ladeflaeche: { spalten: 2, zeilen: 3 },
    faecher: [],
    wagen: Array.from({ length: wagenAnzahl }, (_, i) => ({
      id: id(300 + i),
      name: `Wagen-Name ${i + 1}`,
      untertitel: '',
      material: [],
      platz:
        i < 6 ? { zeile: Math.floor(i / 2) + 1, spalte: (i % 2) + 1, laenge: 1, breite: 1 } : null,
      kisten: [{ kisteId: KISTE, anzahl: 2 }],
    })),
  };
}

const alle = { lkw: true, wagen: true, kisten: true };
const text = (wert: unknown) => JSON.stringify(wert);

describe('Beladung-PDF', () => {
  it('setzt je A4-Hochformatblatt zwei Zettel mit Schnittlinie und Seitenumbruch ab dem zweiten Blatt', () => {
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt: inhaltMit(2) }, daten, {
      stand: '2026-12-01',
      arten: alle,
    });
    // LKW + 2 Wagen + 4 Kisten = 7 Zettel → 4 Blätter
    expect(zettel).toHaveLength(7);
    const seiten = beladungsSeiten(zettel);
    expect(seiten).toHaveLength(4);
    expect(text(seiten[0])).not.toContain('pageBreak');
    expect(seiten.slice(1).every((s) => text(s).includes('"pageBreak":"before"'))).toBe(true);
    expect(text(seiten[0]).match(/"dash":\{"length":4/g)).toHaveLength(1); // Schnittlinie des vollen Blatts
    expect(text(seiten[3]).match(/"dash":\{"length":4/g)).toBeNull(); // letzter Zettel allein
  });

  it('nutzt A4 hochkant ohne Rand und den Rahmen der Vorlage', () => {
    const definition = baueBeladungsDefinition(
      leiteZettelAb({ titel: 'Typ', inhalt: inhaltMit(1) }, daten, {
        stand: '2026-12-01',
        arten: alle,
      }),
      'Beladung Typ',
    );
    expect(definition).toMatchObject({
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [0, 0, 0, 0],
    });
    expect(text(definition.content)).toContain('data:image/png;base64');
  });

  it('der Stand ist rot, alles andere bleibt einfarbig', () => {
    const [lkw] = leiteZettelAb({ titel: 'Typ', inhalt: inhaltMit(1) }, daten, {
      stand: '2026-12-01',
      arten: alle,
    });
    const pdf = text(beladungsSeiten([lkw]));
    expect(pdf).toContain('01.12.2026');
    expect(pdf).toContain('Ein Stellplatz entspricht einer Europalette');
    expect(pdf).toContain('Wagenliste');
    // Keine Abschnittsfarben und keine Kästchen.
    for (const farbe of ['#E65100', '#00838F', '#AD1457', '#6A3FA0'])
      expect(pdf).not.toContain(farbe);
    expect(pdf).toContain('"color":"#EB003C"');
  });

  it('nennt auf dem Wagen-Zettel nur Kisten und keine Platzzahl', () => {
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt: inhaltMit(1) }, daten, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: true, kisten: false },
    });
    const pdf = text(beladungsSeiten(zettel));
    expect(pdf).toContain('Kistenliste');
    expect(pdf).toContain('2×');
    expect(pdf).toContain('Geschirrkiste');
    expect(pdf).not.toMatch(/Plätze\b/);
  });

  it('kürzt lange Listen mit „… und n weitere“', () => {
    const viele = Array.from({ length: 25 }, (_, i) => ({
      menge: `${i + 1}`,
      name: `Wagen ${i + 1}`,
    }));
    const inhalt = text(liste(viele, 26, 86, 300, 0));
    expect(inhalt).toContain('… und 7 weitere');
    expect(inhalt).not.toContain('Wagen 25');
    expect(text(liste(viele.slice(0, 5), 26, 86, 300, 0))).not.toContain('weitere');
  });

  it('zeichnet den Grundriss mit hervorgehobenem Wagen und gestrichelten freien Plätzen', () => {
    const teile = grundriss(inhaltMit(2), 26, 86, 150, 200, 0, id(300), true);
    const pdf = text(teile);
    expect(pdf).toContain(`"color":"#000548"`); // gefüllter, hervorgehobener Wagen
    expect(pdf).toContain('"dash":{"length":2'); // freie Plätze
    expect(pdf).toContain('Fahrerhaus');
  });

  it('bildet einen sicheren Dateinamen', () => {
    expect(beladungDateiname('72 GW/BT02: neu', '2026-12-01')).toBe(
      'Beladung 72 GW_BT02_ neu 2026-12-01.pdf',
    );
    expect(beladungDateiname('  ', '2026-12-01')).toBe('Beladung Fahrzeug 2026-12-01.pdf');
  });
});

describe('Beladung-PDF: einzelnes Material', () => {
  it('druckt Material unter den Kisten auf dem Wagen-Zettel und nennt es im Fußband', () => {
    const inhalt = inhaltMit(1);
    inhalt.wagen[0].material = [
      {
        art: 'frei',
        id: id(801),
        name: 'Gaffa-Tape',
        einheit: 'Rolle',
        menge: 2.5,
        bemerkung: 'schwarz',
      },
    ];
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt }, daten, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: true, kisten: false },
    });
    const pdf = text(beladungsSeiten(zettel));
    expect(pdf.indexOf('Geschirrkiste')).toBeLessThan(pdf.indexOf('Gaffa-Tape'));
    expect(pdf).toContain('2,5');
    expect(pdf).toContain('Rolle (schwarz)');
    expect(pdf).toContain('2 Kisten, 1 Material');
  });

  it('nennt einen leeren Wagen ohne Kisten und Material', () => {
    const inhalt = inhaltMit(1);
    inhalt.wagen[0].kisten = [];
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt }, daten, {
      stand: '2026-12-01',
      arten: { lkw: false, wagen: true, kisten: false },
    });
    expect(text(beladungsSeiten(zettel))).toContain(
      'Noch keine Kisten oder Material auf diesem Wagen',
    );
  });
});

describe('Beladung-PDF: Fächer', () => {
  it('druckt Fach-Zettel mit Kisten und Material und nennt die Fächer auf dem LKW-Zettel', () => {
    const inhalt: BeladungInhalt = {
      ...inhaltMit(1),
      faecher: [
        {
          id: id(500),
          name: 'Werkzeugfach',
          untertitel: '',
          kisten: [{ kisteId: KISTE, anzahl: 2 }],
          material: [
            {
              art: 'frei',
              id: id(600),
              name: 'Gaffa-Tape',
              einheit: 'Rolle',
              menge: 3,
              bemerkung: '',
            },
          ],
        },
      ],
    };
    const zettel = leiteZettelAb({ titel: 'Typ', inhalt }, daten, {
      stand: '2026-12-01',
      arten: { lkw: true, wagen: false, faecher: true, kisten: false },
    });
    const pdf = text(beladungsSeiten(zettel));
    expect(pdf).toContain('Fachliste');
    expect(pdf).toContain('Werkzeugfach');
    expect(pdf).toContain('Gaffa-Tape');
    expect(pdf).toContain('Wagen und Fächer:');
    expect(pdf).toContain('F1');
    expect(pdf).toContain('1 Fächer');
  });
});
