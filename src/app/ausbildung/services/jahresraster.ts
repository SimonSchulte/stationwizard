import { monatIndex } from '../../kern/kalender/datum';
import type { Kategorie } from '../models/plan.model';
import type { HiorgAbgleich } from './hiorg-abgleich';
import { zeitBereichText } from './datum-anzeige';
import type { WochenZeile } from './plan-raster';

/**
 * Art eines Eintrags im Jahresraster „Alle Termine“.
 *
 * `plan` sind Einträge der Kalender-Datenbank (führende Quelle), `dienst` und `veranstaltung`
 * kommen aus dem HiOrg-Kalenderfeed und werden nur angezeigt, `luecke` ist ein Diensttag ohne
 * Ausbildung, `feiertag` ein Feiertag ohne eigenen Plantermin.
 */
export type RasterArt = 'plan' | 'luecke' | 'dienst' | 'veranstaltung' | 'feiertag';

export const RASTER_ARTEN: readonly RasterArt[] = [
  'plan',
  'luecke',
  'dienst',
  'veranstaltung',
  'feiertag',
];

/** Arten, die der Filter einzeln ein- und ausblendet (Lücken gehören zum Plan). */
export type RasterFilterArt = 'plan' | 'dienst' | 'veranstaltung' | 'feiertag';

export interface RasterEintrag {
  /** Stabil für `track`: Termin-Id, HiOrg-Schlüssel oder `<Art>-<Datum>`. */
  readonly schluessel: string;
  readonly art: RasterArt;
  /** Bei einer Lücke leer, sonst die volle Bezeichnung (Thema beziehungsweise HiOrg-Name). */
  readonly titel: string;
  readonly kategorie: Kategorie | '';
  /** Zeitraum nur bei Einträgen ab dem zweiten Tag („bis 9.“): letzter Kalendertag, sonst leer. */
  readonly bis: string;
  /** Der Plantermin hat an diesem Tag eine abweichende HiOrg-Bezeichnung. */
  readonly abweichung: boolean;
  /** Fortsetzungstag eines mehrtägigen Eintrags – der Titel steht am ersten Tag. */
  readonly fortsetzung: boolean;
  /** Der Plantermin ist mit einem gleichnamigen HiOrg-Eintrag verknüpft. */
  readonly verknuepft: boolean;
  /** Beginn und Ende (`19:00–22:30`); leer ohne Uhrzeit und an Fortsetzungstagen. */
  readonly zeit: string;
  /** Plantermin vom Typ „Dienst“ (Dienstabend); nur diese druckt der Aushang fett. */
  readonly dienstabend: boolean;
}

export interface RasterZelle {
  readonly datum: string;
  /** Tag im Monat, 1 bis 31. */
  readonly tag: number;
  /** 0 = Sonntag bis 6 = Samstag. */
  readonly wochentag: number;
  readonly wochenende: boolean;
  /** Der Diensttag der Einheit (Standard Montag); hebt die Druckzeile hervor. */
  readonly diensttag: boolean;
  readonly feiertag: string | null;
  readonly eintraege: readonly RasterEintrag[];
}

export interface RasterMonat {
  readonly index: number;
  /** Genau 31 Plätze; `null`, wo der Monat kürzer ist. */
  readonly zellen: readonly (RasterZelle | null)[];
}

export interface RasterKennzahlen {
  readonly eintraege: number;
  readonly luecken: number;
  readonly dienste: number;
  readonly veranstaltungen: number;
  readonly abweichungen: number;
}

export interface Jahresraster {
  readonly monate: readonly RasterMonat[];
  readonly kennzahlen: RasterKennzahlen;
}

export interface RasterOptionen {
  /** Arten, die ausgeblendet werden; `luecke` folgt `plan`. */
  readonly ausgeblendet?: ReadonlySet<RasterFilterArt>;
}

const MAX_TAGE = 31;

/**
 * Baut das Jahresraster „Alle Termine“ aus dem Wochenraster und dem HiOrg-Abgleich: ein Platz je
 * Kalendertag und Monat, darin alle Einträge des Tages. Rein abgeleitet, nichts wird gespeichert.
 *
 * HiOrg-Einträge, die exakt zu einem Plantermin passen, erscheinen nicht doppelt; der
 * Plantermin trägt dann `verknuepft`. Mehrtägige Einträge stehen an jedem ihrer Tage, die Folgetage
 * als `fortsetzung`.
 */
export function baueJahresraster(
  wochen: readonly WochenZeile[],
  abgleich: HiorgAbgleich,
  optionen: RasterOptionen = {},
): Jahresraster {
  const aus = optionen.ausgeblendet ?? new Set<RasterFilterArt>();
  const monate: (RasterZelle | null)[][] = Array.from({ length: 12 }, () =>
    Array.from({ length: MAX_TAGE }, () => null),
  );
  const zaehler = { eintraege: 0, luecken: 0, dienste: 0, veranstaltungen: 0, abweichungen: 0 };

  for (const slot of wochen.flatMap((woche) => woche.tage)) {
    if (!slot.imJahr) {
      continue;
    }
    const eintraege: RasterEintrag[] = [];
    const hiorgTag = abgleich.nachDatum.get(slot.datum);
    const verknuepfteSchluessel = new Set<string>();
    for (const eintrag of hiorgTag?.treffer.values() ?? []) {
      verknuepfteSchluessel.add(eintrag.schluessel);
    }
    const abweichung = abgleich.tageMitAbweichung.has(slot.datum);

    if (!aus.has('plan')) {
      for (const { termin, segment } of slot.termine) {
        if (!termin.thema.trim()) {
          continue;
        }
        eintraege.push({
          schluessel: termin.id,
          art: 'plan',
          titel: termin.thema.trim(),
          kategorie: termin.kategorie,
          bis: termin.datumBis && termin.datumBis > slot.datum ? termin.datumBis : '',
          abweichung,
          fortsetzung: segment === 'mitte' || segment === 'ende',
          verknuepft: abgleich.terminNachId.has(termin.id),
          zeit: segment === 'mitte' || segment === 'ende' ? '' : zeitBereichText(termin),
          dienstabend: termin.typ === 'dienst',
        });
      }
      if (slot.luecke && !slot.feiertag) {
        eintraege.push({
          schluessel: `luecke-${slot.datum}`,
          art: 'luecke',
          titel: '',
          kategorie: '',
          bis: '',
          abweichung: false,
          fortsetzung: false,
          verknuepft: false,
          zeit: '',
          dienstabend: false,
        });
        zaehler.luecken++;
      }
    }

    for (const hiorg of hiorgTag?.eintraege ?? []) {
      const art: RasterArt = hiorg.art === 'dienst' ? 'dienst' : 'veranstaltung';
      if (aus.has(art) || verknuepfteSchluessel.has(hiorg.schluessel)) {
        continue;
      }
      eintraege.push({
        schluessel: hiorg.schluessel,
        art,
        titel: hiorg.name,
        kategorie: '',
        bis: hiorg.ende > hiorg.beginn ? hiorg.ende : '',
        abweichung: false,
        fortsetzung: hiorg.beginn < slot.datum,
        verknuepft: false,
        zeit:
          hiorg.beginn < slot.datum
            ? ''
            : hiorg.beginnZeit && hiorg.endeZeit
              ? `${hiorg.beginnZeit}–${hiorg.endeZeit}`
              : hiorg.beginnZeit,
        dienstabend: false,
      });
    }

    // Ein Feiertag steht nur dann für sich, wenn nichts anderes den Tag belegt.
    if (slot.feiertag && !aus.has('feiertag') && eintraege.every((e) => e.art !== 'plan')) {
      eintraege.push({
        schluessel: `feiertag-${slot.datum}`,
        art: 'feiertag',
        titel: slot.feiertag,
        kategorie: '',
        bis: '',
        abweichung: false,
        fortsetzung: false,
        verknuepft: false,
        zeit: '',
        dienstabend: false,
      });
    }

    for (const eintrag of eintraege) {
      if (eintrag.fortsetzung) {
        continue;
      }
      if (eintrag.art === 'dienst') {
        zaehler.dienste++;
      } else if (eintrag.art === 'veranstaltung') {
        zaehler.veranstaltungen++;
      }
      if (eintrag.art !== 'luecke') {
        zaehler.eintraege++;
      }
    }
    if (abweichung && !aus.has('plan')) {
      zaehler.abweichungen++;
    }

    const tag = Number(slot.datum.slice(8, 10));
    monate[monatIndex(slot.datum)]![tag - 1] = {
      datum: slot.datum,
      tag,
      wochentag: new Date(`${slot.datum}T00:00:00Z`).getUTCDay(),
      wochenende: slot.tag === 'Sa' || slot.tag === 'So',
      diensttag: slot.istDiensttag,
      feiertag: slot.feiertag,
      eintraege,
    };
  }

  return {
    monate: monate.map((zellen, index) => ({ index, zellen })),
    kennzahlen: zaehler,
  };
}
