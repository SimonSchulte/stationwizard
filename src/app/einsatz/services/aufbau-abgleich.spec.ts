import { describe, expect, it } from 'vitest';
import {
  testId,
  testAufbauInhalt,
  testArtikelStamm,
  testEinheit,
  testKiste,
  testLager,
} from '../testing/aufbau-testdaten';
import { AufbauKistenEintrag } from '../models/aufbau.model';
import {
  artikelHinzufuegen,
  eintragAendern,
  freieKisteHinzufuegen,
  freienArtikelHinzufuegen,
  kisteHinzufuegen,
  kistePositionEntfernen,
  kistePositionHinzufuegen,
} from './aufbau-bearbeiten';
import { kisteWeichtAb, pruefeAufbau } from './aufbau-abgleich';

const lager = testLager(1, 'Halle A', 1);
const wasser = testArtikelStamm(11, 'Trinkwasser', 'Liter', lager.id);
const ohneLager = testArtikelStamm(12, 'Kabel', 'Stück', null);
const kiste = testKiste(21, 'Verbandkiste', lager.id, wasser.id);
const DATEN = { lager: [lager], artikel: [wasser, ohneLager], kisten: [kiste] };

describe('kisteWeichtAb', () => {
  const eintrag = (): AufbauKistenEintrag => {
    const e = testEinheit();
    return kisteHinzufuegen(testAufbauInhalt([e]), e.id, kiste).einheiten[0]!
      .inhalt[0] as AufbauKistenEintrag;
  };
  it('erkennt Gleichheit und jede Abweichung', () => {
    expect(kisteWeichtAb(eintrag(), kiste)).toBe(false);
    expect(kisteWeichtAb(eintrag(), { ...kiste, name: 'Andere' })).toBe(true);
    expect(kisteWeichtAb(eintrag(), { ...kiste, lagerId: null })).toBe(true);
    expect(kisteWeichtAb(eintrag(), { ...kiste, inhalt: [] })).toBe(true);
    expect(
      kisteWeichtAb(eintrag(), { ...kiste, inhalt: [{ ...kiste.inhalt[0]!, menge: 4 }] }),
    ).toBe(true);
  });
});

describe('pruefeAufbau', () => {
  it('meldet leere Einheit und fehlendes Foto als Hinweis', () => {
    const e = testEinheit();
    const p = pruefeAufbau(testAufbauInhalt([e]), DATEN);
    expect(p.map((x) => [x.art, x.schwere])).toEqual([
      ['leere-einheit', 'hinweis'],
      ['ohne-foto', 'hinweis'],
    ]);
  });

  it('meldet Artikel ohne Lager und entfallene Artikel als Fehler', () => {
    const e = testEinheit({ foto: 'data:image/jpeg;base64,AAAA' });
    let inhalt = artikelHinzufuegen(testAufbauInhalt([e]), e.id, ohneLager);
    inhalt = artikelHinzufuegen(inhalt, e.id, testArtikelStamm(99, 'Weg', 'Stück', lager.id));
    const p = pruefeAufbau(inhalt, DATEN);
    expect(p.map((x) => [x.art, x.schwere])).toEqual([
      ['ohne-heimatlager', 'fehler'],
      ['artikel-entfallen', 'fehler'],
    ]);
  });

  it('meldet einen freien Artikel ohne Quelllager als Fehler', () => {
    const e = testEinheit({ name: 'GW' });
    let inhalt = freienArtikelHinzufuegen(testAufbauInhalt([e]), e.id, 'Absperrband', 'Rollen', 4);
    inhalt = freienArtikelHinzufuegen(inhalt, e.id, 'Warnweste', 'Stück', 2, lager.id);
    const fehler = pruefeAufbau(inhalt, DATEN).filter((p) => p.art === 'ohne-heimatlager');
    expect(fehler).toHaveLength(1);
    expect(fehler[0]).toMatchObject({
      schwere: 'fehler',
      eintragId: inhalt.einheiten[0]!.inhalt[0]!.id,
    });
    expect(fehler[0]!.text).toContain('Absperrband');
  });

  it('meldet eine Kiste ohne Inhalt als Fehler, weil der Packzettel nichts kontrollieren kann', () => {
    const e = testEinheit({ name: 'GW' });
    let inhalt = freieKisteHinzufuegen(testAufbauInhalt([e]), e.id, 'TeSi Mat', 1);
    inhalt = kisteHinzufuegen(inhalt, e.id, kiste);
    const probleme = pruefeAufbau(inhalt, DATEN).filter((p) => p.art === 'kiste-ohne-inhalt');
    expect(probleme).toHaveLength(1);
    expect(probleme[0]).toMatchObject({ schwere: 'fehler', einheitId: e.id });
    expect(probleme[0]!.text).toContain('TeSi Mat');
  });

  it('meldet eine Standard-Kiste nicht als Kiste ohne Inhalt, den ersten Inhalt hebt das Kennzeichen auf', () => {
    const e = testEinheit({ name: 'GW' });
    let inhalt = freieKisteHinzufuegen(testAufbauInhalt([e]), e.id, 'Hygiene 1', 1);
    const kisteId = inhalt.einheiten[0]!.inhalt[0]!.id;
    inhalt = eintragAendern(inhalt, e.id, kisteId, { standardInhalt: true });
    expect(pruefeAufbau(inhalt, DATEN).filter((p) => p.art === 'kiste-ohne-inhalt')).toEqual([]);

    inhalt = kistePositionHinzufuegen(inhalt, e.id, kisteId, {
      artikelId: null,
      name: 'Binde',
      einheit: 'Stück',
      menge: 1,
      bemerkung: '',
    });
    const kiste = inhalt.einheiten[0]!.inhalt[0] as AufbauKistenEintrag;
    expect(kiste.standardInhalt).toBeUndefined();
    inhalt = kistePositionEntfernen(inhalt, e.id, kisteId, 0);
    expect(pruefeAufbau(inhalt, DATEN).filter((p) => p.art === 'kiste-ohne-inhalt')).toHaveLength(
      1,
    );
  });

  it('meldet abweichende und entfallene Kisten', () => {
    const e = testEinheit({ foto: 'data:image/jpeg;base64,AAAA' });
    const inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, kiste);
    expect(pruefeAufbau(inhalt, DATEN)).toEqual([]);
    expect(
      pruefeAufbau(inhalt, { ...DATEN, kisten: [{ ...kiste, name: 'Neu' }] }).map((x) => x.art),
    ).toEqual(['kiste-weicht-ab']);
    expect(pruefeAufbau(inhalt, { ...DATEN, kisten: [] }).map((x) => x.art)).toEqual([
      'kiste-entfallen',
    ]);
  });

  it('meldet einen Zettel, der mehrere Streifen braucht', () => {
    const e = testEinheit({ foto: 'data:image/jpeg;base64,AAAA' });
    let inhalt = testAufbauInhalt([e]);
    for (let i = 0; i < 30; i++) inhalt = artikelHinzufuegen(inhalt, e.id, wasser);
    const p = pruefeAufbau(inhalt, DATEN);
    expect(p.map((x) => x.art)).toEqual(['zettel-zu-voll']);
    expect(p[0]!.text).toContain('2 Streifen');
  });
});

describe('pruefeAufbau: Herkunft aus einer Beladung', () => {
  const herkunft = { beladungId: testId(401), wagenId: testId(301), kisteId: null };
  const beladungen = [
    {
      id: testId(401),
      titel: '72 GW BT02',
      inhalt: {
        ladeflaeche: { spalten: 1, zeilen: 1 },
        faecher: [],
        wagen: [
          { id: testId(301), name: 'Küche', untertitel: '', platz: null, kisten: [], material: [] },
        ],
      },
    },
  ];
  const einheitMit = (eintrag: Record<string, unknown>) => {
    const e = testEinheit({ foto: 'x' });
    return testAufbauInhalt([
      {
        ...e,
        inhalt: [
          {
            art: 'artikel',
            id: testId(60),
            artikelId: ohneLager.id,
            menge: 1,
            bemerkung: '',
            lagerId: null,
            phase: null,
            ...eintrag,
          } as never,
        ],
      },
    ]);
  };

  it('meldet einen Artikel mit Herkunft nicht als „ohne Lager“', () => {
    const probleme = pruefeAufbau(einheitMit({ herkunft }), { ...DATEN, beladungen });
    expect(probleme.filter((p) => p.art === 'ohne-heimatlager')).toEqual([]);
    expect(probleme.filter((p) => p.art === 'herkunft-entfallen')).toEqual([]);
  });

  it('meldet eine entfallene Herkunft als Fehler, aber nur wenn die Beladungen geladen sind', () => {
    const entfallen = { ...herkunft, wagenId: testId(999) };
    const probleme = pruefeAufbau(einheitMit({ herkunft: entfallen }), { ...DATEN, beladungen });
    expect(probleme.find((p) => p.art === 'herkunft-entfallen')).toMatchObject({
      schwere: 'fehler',
      eintragId: testId(60),
    });
    expect(
      pruefeAufbau(einheitMit({ herkunft: entfallen }), DATEN).filter(
        (p) => p.art === 'herkunft-entfallen',
      ),
    ).toEqual([]);
  });
});

describe('pruefeAufbau: Herkunft einer Kiste', () => {
  it('meldet eine entfallene Herkunft auch an einer Kiste', () => {
    const e = testEinheit({ foto: 'x' });
    const inhalt = testAufbauInhalt([
      {
        ...e,
        inhalt: [
          {
            art: 'kiste',
            id: testId(61),
            kisteId: null,
            name: 'Geschirrkiste',
            lagerId: null,
            anzahl: 1,
            inhalt: [],
            standardInhalt: true,
            herkunft: { beladungId: testId(999), wagenId: testId(301), kisteId: null },
            phase: null,
          } as never,
        ],
      },
    ]);
    const probleme = pruefeAufbau(inhalt, { ...DATEN, beladungen: [] });
    expect(probleme.find((p) => p.art === 'herkunft-entfallen')).toMatchObject({
      eintragId: testId(61),
    });
  });
});
