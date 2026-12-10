import { describe, expect, it } from 'vitest';
import { testAufbau, testAufbauInhalt, testEinheit, testId } from '../testing/aufbau-testdaten';
import { AufbauEintrag } from '../models/aufbau.model';
import {
  istAufbau,
  istAufbauInhalt,
  istAufbauVorlage,
  istAufbauVorlageKopf,
} from './aufbau-pruefung';

const artikel = (extra: Record<string, unknown> = {}) =>
  ({
    art: 'artikel',
    id: crypto.randomUUID(),
    artikelId: testId(11),
    menge: 2,
    bemerkung: '',
    lagerId: null,
    phase: null,
    ...extra,
  }) as unknown as AufbauEintrag;

describe('Prüfung des Aufbaus', () => {
  it('nimmt einen gültigen Aufbau und eine Vorlage an', () => {
    const inhalt = testAufbauInhalt([testEinheit({}, [artikel()])]);
    expect(istAufbau(testAufbau(inhalt))).toBe(true);
    expect(istAufbauVorlage({ id: testId(1), titel: 'Standard', inhalt })).toBe(true);
  });

  it.each([
    [
      'Wagen im Wagen',
      () => {
        const innen = testEinheit({ name: 'innen' });
        const aussen = testEinheit({}, [{ art: 'wagen', id: crypto.randomUUID(), einheit: innen }]);
        return testAufbauInhalt([aussen]);
      },
    ],
    [
      'doppelte Id über Ebenen',
      () => {
        const id = crypto.randomUUID();
        return testAufbauInhalt([testEinheit({ id }, [artikel({ id })])]);
      },
    ],
    ['Menge null', () => testAufbauInhalt([testEinheit({}, [artikel({ menge: 0 })])])],
    [
      'Menge mit vier Nachkommastellen',
      () => testAufbauInhalt([testEinheit({}, [artikel({ menge: 1.0001 })])]),
    ],
    ['unbekannte Phase', () => testAufbauInhalt([testEinheit({}, [artikel({ phase: 'x' })])])],
    ['unbekanntes Feld', () => testAufbauInhalt([testEinheit({ extra: 1 } as never)])],
    ['unbekannte Farbe', () => testAufbauInhalt([testEinheit({ farbe: 'rot' as never })])],
    ['Foto kein JPEG', () => testAufbauInhalt([testEinheit({ foto: 'data:image/png;base64,AA' })])],
    [
      'mehr als 60 Einheiten',
      () => testAufbauInhalt(Array.from({ length: 61 }, () => testEinheit())),
    ],
  ])('lehnt ab: %s', (_name, bauen) => {
    expect(istAufbauInhalt(bauen())).toBe(false);
  });

  it('prüft Kopfdaten der Vorlagenliste', () => {
    const kopf = {
      id: testId(1),
      titel: 'Standard',
      version: 1,
      einheiten: 2,
      kisten: 3,
      positionen: 4,
      geaendertAm: 'x',
    };
    expect(istAufbauVorlageKopf(kopf)).toBe(true);
    expect(istAufbauVorlageKopf({ ...kopf, kisten: -1 })).toBe(false);
    expect(istAufbauVorlageKopf({ ...kopf, extra: 1 })).toBe(false);
  });

  it('nimmt einen Platz nur zusammen mit einem Lager an', () => {
    const gueltig = (eintrag: AufbauEintrag) =>
      istAufbauInhalt(testAufbauInhalt([testEinheit({}, [eintrag])]));
    expect(gueltig(artikel({ lagerId: testId(1), platzId: testId(2) }))).toBe(true);
    expect(gueltig(artikel({ lagerId: null, platzId: testId(2) }))).toBe(false);
    expect(gueltig(artikel({ lagerId: testId(1), platzId: 'kein-uuid' }))).toBe(false);
    expect(gueltig(artikel({ lagerId: testId(1) }))).toBe(true);
  });
});

describe('Prüfung der Herkunft aus einer Beladung', () => {
  const herkunft = { beladungId: testId(401), wagenId: testId(301), kisteId: testId(101) };
  const inhaltMit = (extra: Record<string, unknown>) =>
    testAufbauInhalt([testEinheit({}, [artikel(extra)])]);

  it('nimmt eine Herkunft mit und ohne Kiste an', () => {
    expect(istAufbauInhalt(inhaltMit({ herkunft }))).toBe(true);
    expect(istAufbauInhalt(inhaltMit({ herkunft: { ...herkunft, kisteId: null } }))).toBe(true);
  });

  it.each([
    ['zusammen mit einem Lager', { herkunft, lagerId: testId(1) }],
    ['zusammen mit einem Platz', { herkunft, platzId: testId(5) }],
    ['mit unbekanntem Feld', { herkunft: { ...herkunft, x: 1 } }],
    ['ohne Wagen', { herkunft: { beladungId: herkunft.beladungId, kisteId: null } }],
    ['mit ungültiger Kennung', { herkunft: { ...herkunft, wagenId: 'kaputt' } }],
    ['als Text', { herkunft: 'Wagen 1' }],
  ])('lehnt ab: %s', (_name, extra) => {
    expect(istAufbauInhalt(inhaltMit(extra))).toBe(false);
  });

  it('gilt auch für den freien Artikel', () => {
    const frei = {
      art: 'frei',
      id: crypto.randomUUID(),
      name: 'Tape',
      einheit: 'Rolle',
      menge: 1,
      bemerkung: '',
      lagerId: null,
      herkunft,
      phase: null,
    } as unknown as AufbauEintrag;
    expect(istAufbauInhalt(testAufbauInhalt([testEinheit({}, [frei])]))).toBe(true);
  });
});

describe('Prüfung der Herkunft an einer Kiste', () => {
  const herkunft = { beladungId: testId(401), wagenId: testId(301), kisteId: null };
  const kisteMit = (extra: Record<string, unknown>) =>
    ({
      art: 'kiste',
      id: crypto.randomUUID(),
      kisteId: null,
      name: 'Geschirrkiste',
      lagerId: null,
      anzahl: 1,
      inhalt: [],
      phase: null,
      ...extra,
    }) as unknown as AufbauEintrag;

  it('nimmt eine Herkunft ohne Lager an, lehnt sie mit Lager oder Platz ab', () => {
    expect(istAufbauInhalt(testAufbauInhalt([testEinheit({}, [kisteMit({ herkunft })])]))).toBe(
      true,
    );
    expect(
      istAufbauInhalt(
        testAufbauInhalt([testEinheit({}, [kisteMit({ herkunft, lagerId: testId(1) })])]),
      ),
    ).toBe(false);
    expect(
      istAufbauInhalt(
        testAufbauInhalt([testEinheit({}, [kisteMit({ herkunft, platzId: testId(5) })])]),
      ),
    ).toBe(false);
  });
});
