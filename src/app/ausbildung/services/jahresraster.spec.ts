import { describe, expect, it } from 'vitest';
import type { HiorgEintrag } from '../models/hiorg-kalender.model';
import { type Termin, leererTermin } from '../models/plan.model';
import { baueHiorgAbgleich } from './hiorg-abgleich';
import { baueJahresraster } from './jahresraster';
import { baueWochenraster } from './plan-raster';

function termin(datum: string, aenderung: Partial<Termin> = {}): Termin {
  return { ...leererTermin(datum), ...aenderung };
}

function hiorg(zusatz: Partial<HiorgEintrag> & { name: string; beginn: string }): HiorgEintrag {
  return {
    schluessel: `test|${zusatz.beginn}|${zusatz.name}`,
    ende: zusatz.beginn,
    beginnZeit: '',
    endeZeit: '',
    art: 'dienst',
    url: null,
    id: 'test-id',
    ...zusatz,
  };
}

function raster(
  termine: Termin[],
  eintraege: HiorgEintrag[],
  ausgeblendet: Parameters<typeof baueJahresraster>[2] = {},
) {
  const wochen = baueWochenraster(2026, termine, new Map([['2026-12-25', 'Weihnachten']]), 'Mo');
  return baueJahresraster(wochen, baueHiorgAbgleich(eintraege, termine, 2026), ausgeblendet);
}

const zelle = (r: ReturnType<typeof raster>, datum: string) =>
  r.monate[Number(datum.slice(5, 7)) - 1]!.zellen[Number(datum.slice(8, 10)) - 1]!;

describe('baueJahresraster', () => {
  it('führt je Monat 31 Plätze und lässt nicht vorhandene Tage leer', () => {
    const r = raster([], []);

    expect(r.monate).toHaveLength(12);
    expect(r.monate.every((m) => m.zellen.length === 31)).toBe(true);
    expect(r.monate[1]!.zellen[27]).not.toBeNull(); // 28. Februar 2026
    expect(r.monate[1]!.zellen[28]).toBeNull(); // 29. Februar gibt es 2026 nicht
    expect(r.monate[3]!.zellen[30]).toBeNull(); // 31. April
  });

  it('zeigt Plantermin, HiOrg-Dienst, HiOrg-Veranstaltung und Feiertag an ihren Tagen', () => {
    const r = raster(
      [termin('2026-03-02', { thema: 'Erfundenes Thema', kategorie: 'SAN' })],
      [
        hiorg({ beginn: '2026-03-07', name: 'Erfundener Dienst' }),
        hiorg({ beginn: '2026-03-14', name: 'Erfundener Lehrgang', art: 'termin' }),
      ],
    );

    expect(zelle(r, '2026-03-02').eintraege.map((e) => [e.art, e.titel])).toEqual([
      ['plan', 'Erfundenes Thema'],
    ]);
    expect(zelle(r, '2026-03-07').eintraege[0]).toMatchObject({ art: 'dienst' });
    expect(zelle(r, '2026-03-14').eintraege[0]).toMatchObject({ art: 'veranstaltung' });
    expect(zelle(r, '2026-12-25').eintraege[0]).toMatchObject({
      art: 'feiertag',
      titel: 'Weihnachten',
    });
  });

  it('zeigt einen HiOrg-Eintrag mit exakt gleichem Namen nicht doppelt', () => {
    const r = raster(
      [termin('2026-03-02', { thema: 'Erfundenes Thema' })],
      [hiorg({ beginn: '2026-03-02', name: 'Erfundenes Thema', art: 'termin' })],
    );

    const eintraege = zelle(r, '2026-03-02').eintraege;
    expect(eintraege).toHaveLength(1);
    expect(eintraege[0]).toMatchObject({ art: 'plan', verknuepft: true });
  });

  it('markiert einen Plantermin, dessen HiOrg-Name abweicht', () => {
    const r = raster(
      [termin('2026-03-02', { thema: 'Thema laut Plan' })],
      [hiorg({ beginn: '2026-03-02', name: 'Thema laut HiOrg', art: 'termin' })],
    );

    expect(zelle(r, '2026-03-02').eintraege[0]).toMatchObject({ art: 'plan', abweichung: true });
    expect(r.kennzahlen.abweichungen).toBe(1);
  });

  it('führt einen mehrtägigen Eintrag an jedem Tag, die Folgetage als Fortsetzung', () => {
    const r = raster(
      [],
      [hiorg({ beginn: '2026-05-08', ende: '2026-05-09', name: 'Schützenfest' })],
    );

    expect(zelle(r, '2026-05-08').eintraege[0]).toMatchObject({
      fortsetzung: false,
      bis: '2026-05-09',
    });
    expect(zelle(r, '2026-05-09').eintraege[0]).toMatchObject({ fortsetzung: true });
    expect(r.kennzahlen.dienste).toBe(1);
  });

  it('zählt Lücken und zeigt sie als eigenen Eintrag', () => {
    const r = raster([], []);

    expect(zelle(r, '2026-01-05').eintraege[0]).toMatchObject({ art: 'luecke' });
    expect(r.kennzahlen.luecken).toBeGreaterThan(40);
  });

  it('lässt ausgeblendete Arten weg; Lücken folgen dem Plan', () => {
    const eintraege = [hiorg({ beginn: '2026-03-07', name: 'Erfundener Dienst' })];

    const ohneDienste = raster([], eintraege, { ausgeblendet: new Set(['dienst']) });
    expect(zelle(ohneDienste, '2026-03-07').eintraege).toEqual([]);

    const ohnePlan = raster([], eintraege, { ausgeblendet: new Set(['plan']) });
    expect(ohnePlan.kennzahlen.luecken).toBe(0);
    expect(zelle(ohnePlan, '2026-03-07').eintraege[0]).toMatchObject({ art: 'dienst' });
  });
});
