import { describe, expect, it } from 'vitest';
import type { HiorgEintrag } from '../models/hiorg-kalender.model';
import { type Termin, leererTermin } from '../models/plan.model';
import { baueHiorgAbgleich } from './hiorg-abgleich';
import { baueDruckSeiten, druckText } from './jahresplan-druck-modell';
import {
  baueJahresplanPdfDefinition,
  kuerzeAufZeilen,
  passendeSchriftGroesse,
  zeilenHoehe,
} from './jahresplan-pdf-definition';
import { baueJahresraster } from './jahresraster';
import { baueWochenraster } from './plan-raster';

const AUSHANG = { stand: '10.12.2026', verantwortlicher: '', ortsverein: 'Ortsverein Bielefeld' };

function termin(datum: string, aenderung: Partial<Termin> = {}): Termin {
  return { ...leererTermin(datum), ...aenderung };
}

const MEHRTAEGIG: HiorgEintrag = {
  schluessel: 'dienst-1',
  beginn: '2026-05-08',
  ende: '2026-05-09',
  beginnZeit: '',
  endeZeit: '',
  name: 'Erfundener Sanitätsdienst',
  art: 'dienst',
  url: null,
  id: '1',
};

function seiten() {
  const termine = [termin('2026-03-02', { thema: 'Erfundenes Thema', kategorie: 'SAN' })];
  const wochen = baueWochenraster(2026, termine, new Map([['2026-12-25', 'Weihnachten']]), 'Mo');
  return baueDruckSeiten(
    baueJahresraster(wochen, baueHiorgAbgleich([MEHRTAEGIG], termine, 2026)).monate,
  );
}

describe('Druckseiten des Jahresplans', () => {
  it('übernimmt Beginn und Ende der Termine in den Druck', () => {
    const termine = [
      termin('2026-03-02', { thema: 'Erfundenes Thema', beginnZeit: '18:00', endeZeit: '20:00' }),
    ];
    const wochen = baueWochenraster(2026, termine, new Map(), 'Mo');
    const maerz = baueDruckSeiten(
      baueJahresraster(wochen, baueHiorgAbgleich([], termine, 2026)).monate,
    )[2]!;
    const tag = maerz.haelften[0]!.tage[1]!;

    expect(tag.eintraege[0]).toMatchObject({ zeit: '18:00–20:00' });
  });

  it('bildet je Monat eine Seite mit zwei Hälften, die alle Tage abdecken', () => {
    const alle = seiten();

    expect(alle).toHaveLength(12);
    expect(alle[0]!.monat).toBe('Januar');
    expect(alle[0]!.haelften.map((h) => h.bereich)).toEqual(['1. bis 16.', '17. bis 31.']);
    expect(alle[1]!.haelften.map((h) => h.bereich)).toEqual(['1. bis 14.', '15. bis 28.']);
    for (const seite of alle) {
      expect(seite.haelften.flatMap((h) => h.tage)).toHaveLength(
        new Date(Date.UTC(2026, alle.indexOf(seite) + 1, 0)).getUTCDate(),
      );
    }
  });

  it('nennt Ende beziehungsweise Fortsetzung mehrtägiger Einträge im Text', () => {
    const mai = seiten()[4]!.haelften[0]!.tage;

    expect(mai[7]!.eintraege[0]!.text).toBe('Erfundener Sanitätsdienst (bis 9.5.)');
    expect(mai[8]!.eintraege[0]!.text).toBe('Erfundener Sanitätsdienst (Fortsetzung)');
  });

  it('lässt den Text einer Lücke leer, damit sie als Schreiblinie gedruckt wird', () => {
    const jan = seiten()[0]!.haelften[0]!.tage;

    expect(jan[4]!.eintraege[0]).toMatchObject({ art: 'luecke', text: '' });
  });

  it('markiert nur Termine vom Typ Dienst als Dienstabend', () => {
    const termine = [
      termin('2026-03-02', { thema: 'Erfundener Dienst', typ: 'dienst' }),
      termin('2026-03-03', { thema: 'Erfundener Termin', typ: 'termin' }),
    ];
    const wochen = baueWochenraster(2026, termine, new Map(), 'Mo');
    const maerz = baueDruckSeiten(
      baueJahresraster(wochen, baueHiorgAbgleich([], termine, 2026)).monate,
    )[2]!;
    const tage = maerz.haelften[0]!.tage;

    expect(tage[1]!.eintraege[0]!.dienstabend).toBe(true);
    expect(tage[2]!.eintraege[0]!.dienstabend).toBe(false);
  });

  it('druckText kennt keinen Text für eine Lücke', () => {
    expect(
      druckText({
        schluessel: 'x',
        art: 'luecke',
        titel: '',
        kategorie: '',
        bis: '',
        abweichung: false,
        fortsetzung: false,
        verknuepft: false,
        zeit: '',
        dienstabend: false,
      }),
    ).toBe('');
  });
});

describe('PDF-Definition des Jahresplans', () => {
  it('kürzt Text auf zwei Zeilen und hängt ein Auslassungszeichen an', () => {
    const lang = 'Sehr langer Titel '.repeat(20).trim();

    const gekuerzt = kuerzeAufZeilen(lang, 9);

    expect(gekuerzt.endsWith('…')).toBe(true);
    expect(gekuerzt.length).toBeLessThan(lang.length);
    expect(kuerzeAufZeilen('Kurzer Titel', 9)).toBe('Kurzer Titel');
  });

  it('gibt einem Tag mit Eintrag zwei Zeilen je Eintrag, einem leeren Tag eine', () => {
    const leer = { tag: 1, wochentag: 'Mo', wochenende: false, diensttag: true, eintraege: [] };
    const einer = {
      ...leer,
      eintraege: [{ art: 'plan' as const, text: 'x', zeit: '', dienstabend: false }],
    };

    expect(zeilenHoehe(einer, 9) - 2 * 0.5).toBeGreaterThan(zeilenHoehe(leer, 9) * 1.6);
  });

  it('verkleinert die Schrift nur, wenn ein Monat nicht passt', () => {
    const dicht = {
      monat: 'Test',
      haelften: [
        {
          bereich: '1. bis 16.',
          tage: Array.from({ length: 16 }, (_, i) => ({
            tag: i + 1,
            wochentag: 'Mo',
            wochenende: false,
            diensttag: false,
            eintraege: [
              { art: 'plan' as const, text: 'a', zeit: '19:00–22:30', dienstabend: true },
              { art: 'dienst' as const, text: 'b', zeit: '', dienstabend: false },
            ],
          })),
        },
      ],
    };

    expect(passendeSchriftGroesse(seiten()[0]!)).toBe(9);
    expect(passendeSchriftGroesse(dicht)).toBeLessThan(9);
  });

  it('baut A4 quer mit Maven Pro, einem Seitenumbruch je Monat und dem Logo in der Kopfzeile', () => {
    const definition = baueJahresplanPdfDefinition(seiten(), 2026, '<svg></svg>', AUSHANG);
    const inhalt = definition.content as { pageBreak?: string }[];
    const kopf = (definition.header as () => { svg: string })();

    expect(definition.pageOrientation).toBe('landscape');
    expect(definition.defaultStyle).toMatchObject({ font: 'MavenPro' });
    expect(inhalt).toHaveLength(12);
    expect(inhalt.map((i) => i.pageBreak)).toEqual([
      undefined,
      ...Array.from({ length: 11 }, () => 'before'),
    ]);
    expect(kopf.svg).toBe('<svg></svg>');
  });
});
