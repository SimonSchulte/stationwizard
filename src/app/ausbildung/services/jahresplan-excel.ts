import { MONATSNAMEN, isoZuSerial, wochentag } from '../../kern/kalender/datum';
import { zeitBereichText } from './datum-anzeige';
import { druckText } from './jahresplan-druck-modell';
import { NICHT_BESETZT, type Aushangangaben } from './jahresplan-pdf-definition';
import type { RasterArt, RasterMonat } from './jahresraster';
import type { Jahresueberblick } from './jahresueberblick';

/** Eine Zeile der Excel-Ausgabe: ein Eintrag (oder ein Tag ohne Eintrag) mit denselben Inhalten wie der Aushang. */
export interface ExcelZeile {
  /** ISO-Datum; wird als echtes Excel-Datum geschrieben. */
  readonly datum: string;
  readonly zeit: string;
  readonly eintrag: string;
  readonly kategorie: string;
  readonly art: string;
}

export const EXCEL_KOPF = ['Monat', 'Datum', 'Wochentag', 'Zeit', 'Eintrag', 'Kategorie', 'Art'];

const ART_NAMEN: Record<RasterArt, string> = {
  plan: 'Plan',
  luecke: 'Offen',
  dienst: 'HiOrg-Dienst',
  veranstaltung: 'HiOrg-Veranstaltung',
  feiertag: 'Feiertag',
};

function isoDatum(jahr: number, monatIndex: number, tag: number): string {
  return `${jahr}-${String(monatIndex + 1).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
}

/**
 * Zeilen des Jahresplans „Alle Termine“: jeder Kalendertag, je Eintrag eine Zeile, ein Tag
 * ohne Eintrag eine leere Zeile. Lücken stehen wie im Aushang als „N.N.“. Keine Belegungszahlen.
 */
export function baueJahresplanZeilen(monate: readonly RasterMonat[], jahr: number): ExcelZeile[] {
  const zeilen: ExcelZeile[] = [];
  for (const monat of monate) {
    for (const zelle of monat.zellen) {
      if (!zelle) {
        continue;
      }
      const datum = isoDatum(jahr, monat.index, zelle.tag);
      if (zelle.eintraege.length === 0) {
        zeilen.push({ datum, zeit: '', eintrag: '', kategorie: '', art: '' });
        continue;
      }
      for (const e of zelle.eintraege) {
        zeilen.push({
          datum,
          zeit: e.zeit,
          eintrag: e.art === 'luecke' ? NICHT_BESETZT : druckText(e),
          kategorie: e.art === 'plan' ? e.kategorie : '',
          art: ART_NAMEN[e.art],
        });
      }
    }
  }
  return zeilen;
}

/** Zeilen des Jahresüberblicks: nur die Diensttage, Lücken als „N.N.“, Zeit wie im Aushang. */
export function baueUeberblickZeilen(daten: Jahresueberblick): ExcelZeile[] {
  return daten.monate.flatMap((monat) =>
    monat.zellen.map((zelle): ExcelZeile => {
      if (zelle.luecke && !zelle.feiertag) {
        return {
          datum: zelle.datum,
          zeit: '',
          eintrag: NICHT_BESETZT,
          kategorie: '',
          art: 'Offen',
        };
      }
      return {
        datum: zelle.datum,
        zeit: zelle.termin ? zeitBereichText(zelle.termin) : zelle.zeit,
        eintrag: zelle.titel,
        kategorie: zelle.termin && !zelle.feiertag ? zelle.kategorie : '',
        art: zelle.termin && !zelle.feiertag ? 'Plan' : 'Feiertag',
      };
    }),
  );
}

/**
 * Baut die Arbeitsmappe: ein Blatt mit der Tabelle (filterbar, Kopfzeile fixiert) und ein
 * Blatt „Angaben“ mit Ortsverein, Stand und Verantwortlichem wie im Fuß des Aushangs.
 */
export async function baueAushangExcel(
  titel: string,
  zeilen: readonly ExcelZeile[],
  aushang: Aushangangaben,
): Promise<ArrayBuffer> {
  const XLSX = await import('@e965/xlsx');
  const daten = zeilen.map((z) => [
    MONATSNAMEN[Number(z.datum.slice(5, 7)) - 1]!,
    isoZuSerial(z.datum),
    wochentag(z.datum),
    z.zeit,
    z.eintrag,
    z.kategorie,
    z.art,
  ]);
  const blatt = XLSX.utils.aoa_to_sheet([EXCEL_KOPF, ...daten]);
  daten.forEach((_, i) => {
    const zelle = blatt[XLSX.utils.encode_cell({ r: i + 1, c: 1 })];
    if (zelle) {
      zelle.t = 'n';
      zelle.z = 'DD.MM.YYYY';
    }
  });
  blatt['!cols'] = [10, 12, 11, 13, 56, 10, 20].map((wch) => ({ wch }));
  blatt['!autofilter'] = { ref: `A1:G${daten.length + 1}` };
  blatt['!freeze'] = { xSplit: 0, ySplit: 1 };

  const angaben = XLSX.utils.aoa_to_sheet([
    ['Titel', titel],
    ['Ortsverein', aushang.ortsverein],
    ['Stand', aushang.stand],
    ['Verantwortlich', aushang.verantwortlicher.trim() || NICHT_BESETZT],
  ]);
  angaben['!cols'] = [{ wch: 16 }, { wch: 48 }];

  const mappe = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(mappe, blatt, titel.slice(0, 31));
  XLSX.utils.book_append_sheet(mappe, angaben, 'Angaben');
  return XLSX.write(mappe, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}
