import { describe, expect, it } from 'vitest';
import { type Termin, leererTermin } from '../models/plan.model';
import { baueJahresueberblick } from './jahresueberblick';
import {
  UEBERBLICK_TABELLEN_HOEHE,
  UEBERBLICK_VERFUEGBAR,
  baueJahresueberblickPdfDefinition,
} from './jahresueberblick-pdf-definition';
import { baueWochenraster } from './plan-raster';

const AUSHANG = { stand: '10.12.2026', verantwortlicher: '', ortsverein: 'Ortsverein Bielefeld' };

function termin(datum: string, aenderung: Partial<Termin> = {}): Termin {
  return { ...leererTermin(datum), ...aenderung };
}

function definition() {
  const termine = [termin('2026-03-02', { thema: 'Erfundenes Thema', kategorie: 'SAN' })];
  const wochen = baueWochenraster(2026, termine, new Map([['2026-12-28', 'Feiertag']]), 'Mo');
  return baueJahresueberblickPdfDefinition(
    baueJahresueberblick(wochen, new Set()),
    2026,
    'Montag',
    '<svg></svg>',
    AUSHANG,
  );
}

describe('PDF-Definition des Jahresüberblicks', () => {
  it('baut eine A4-quer-Seite mit zwölf Monatszeilen, die auf die Seite passt', () => {
    const d = definition();
    const inhalt = d.content as { table?: { body: unknown[][] } }[];
    const tabelle = inhalt.find((i) => i.table)!.table!;

    expect(d.pageOrientation).toBe('landscape');
    expect(tabelle.body).toHaveLength(12);
    expect(UEBERBLICK_TABELLEN_HOEHE).toBeLessThan(UEBERBLICK_VERFUEGBAR);
  });

  it('nennt Beginn und Ende auch beim üblichen Dienstabend', () => {
    const termine = [
      termin('2026-03-02', {
        thema: 'Erfundenes Thema',
        typ: 'dienst',
        beginnZeit: '19:00',
        endeZeit: '22:30',
      }),
    ];
    const wochen = baueWochenraster(2026, termine, new Map(), 'Mo');
    const d = baueJahresueberblickPdfDefinition(
      baueJahresueberblick(wochen, new Set()),
      2026,
      'Montag',
      '<svg></svg>',
      AUSHANG,
    );

    expect(JSON.stringify(d.content)).toContain('19:00–22:30');
  });

  it('zeigt keine Belegungsstatistik, sondern nur den Namen der Diensttage', () => {
    const inhalt = definition().content as { text?: string }[];

    expect(inhalt[1]!.text).toBe('Ortsverein Bielefeld · Montage');
    expect(JSON.stringify(definition().content)).not.toMatch(/belegt/);
  });

  it('druckt Lücken als N.N. und nennt im Fuß Stand und Verantwortlichen', () => {
    const d = definition();
    const fuss = JSON.stringify((d.footer as () => unknown)());

    expect(JSON.stringify(d.content)).toContain('N.N.');
    expect(JSON.stringify(d.content)).not.toContain('Lücke');
    expect(fuss).toContain('Stand: 10.12.2026 · Verantwortlich: N.N.');
  });
});
