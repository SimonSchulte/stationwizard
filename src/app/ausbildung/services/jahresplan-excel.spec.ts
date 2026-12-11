import { describe, expect, it } from 'vitest';
import * as XLSX from '@e965/xlsx';
import { type Termin, leererTermin } from '../models/plan.model';
import { baueAushangExcel, baueJahresplanZeilen, baueUeberblickZeilen } from './jahresplan-excel';
import { baueHiorgAbgleich } from './hiorg-abgleich';
import { baueJahresraster } from './jahresraster';
import { baueJahresueberblick } from './jahresueberblick';
import { baueWochenraster } from './plan-raster';

const AUSHANG = { stand: '10.12.2026', verantwortlicher: '', ortsverein: 'Ortsverein Test' };

function termin(datum: string, aenderung: Partial<Termin> = {}): Termin {
  return { ...leererTermin(datum), ...aenderung };
}

function wochen() {
  const termine = [termin('2026-03-02', { thema: 'Erfundenes Thema', kategorie: 'SAN' })];
  return baueWochenraster(2026, termine, new Map(), 'Mo');
}

describe('Excel-Ausgabe des Aushangs', () => {
  it('führt im Überblick Thema und Kategorie, Lücken als N.N.', () => {
    const zeilen = baueUeberblickZeilen(baueJahresueberblick(wochen(), new Set()));
    expect(zeilen.find((z) => z.datum === '2026-03-02')).toMatchObject({
      eintrag: 'Erfundenes Thema',
      kategorie: 'SAN',
    });
    expect(zeilen.find((z) => z.datum === '2026-03-09')?.eintrag).toBe('N.N.');
  });

  it('listet im Jahresplan jeden Tag des Jahres', () => {
    const zeilen = baueJahresplanZeilen(
      baueJahresraster(wochen(), baueHiorgAbgleich([], [], 2026)).monate,
      2026,
    );
    expect(new Set(zeilen.map((z) => z.datum)).size).toBe(365);
  });

  it('schreibt echte Datumswerte, Kopfzeile und ein Blatt Angaben', async () => {
    const zeilen = baueUeberblickZeilen(baueJahresueberblick(wochen(), new Set()));
    const mappe = XLSX.read(await baueAushangExcel('Jahresüberblick 2026', zeilen, AUSHANG), {
      type: 'array',
    });
    expect(mappe.SheetNames).toEqual(['Jahresüberblick 2026', 'Angaben']);
    const blatt = mappe.Sheets['Jahresüberblick 2026']!;
    expect(blatt['A1']?.v).toBe('Monat');
    expect(blatt['B2']?.t).toBe('n');
    const angaben = XLSX.utils.sheet_to_json<string[]>(mappe.Sheets['Angaben']!, { header: 1 });
    expect(angaben).toContainEqual(['Verantwortlich', 'N.N.']);
  });
});
