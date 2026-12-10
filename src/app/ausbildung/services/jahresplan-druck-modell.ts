import { MONATSNAMEN } from '../../kern/kalender/datum';
import type { RasterEintrag, RasterMonat } from './jahresraster';

/** Ein Eintrag einer Druckzeile; `kuerzel` unterscheidet nur die Gestaltung, nie eine Farbe. */
export interface DruckEintrag {
  readonly art: RasterEintrag['art'];
  readonly text: string;
  /** Beginn und Ende, etwa `19:00–22:30`; leer ohne Uhrzeit. */
  readonly zeit: string;
  /** Dienstabend: nur dieser wird im Druck fett gesetzt. */
  readonly dienstabend: boolean;
}

export interface DruckTag {
  readonly tag: number;
  /** Zwei Buchstaben: `Mo`, `Di`, … */
  readonly wochentag: string;
  readonly wochenende: boolean;
  readonly diensttag: boolean;
  readonly eintraege: readonly DruckEintrag[];
}

/** Eine Seite des Drucks: ein Monat, die Tage auf zwei Hälften verteilt. */
export interface DruckSeite {
  readonly monat: string;
  readonly haelften: readonly {
    readonly bereich: string;
    readonly tage: readonly DruckTag[];
  }[];
}

const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'] as const;

/** Text eines Eintrags im Druck: Ende eines Zeitraums beziehungsweise Fortsetzung stehen dabei. */
export function druckText(eintrag: RasterEintrag): string {
  if (eintrag.art === 'luecke') {
    return '';
  }
  if (eintrag.fortsetzung) {
    return `${eintrag.titel} (Fortsetzung)`;
  }
  if (eintrag.bis) {
    const tag = Number(eintrag.bis.slice(8, 10));
    const monat = Number(eintrag.bis.slice(5, 7));
    return `${eintrag.titel} (bis ${tag}.${monat}.)`;
  }
  return eintrag.titel;
}

/**
 * Teilt das Jahresraster in Druckseiten: ein Monat je Seite, die Tage in zwei Hälften
 * (1. bis zur Mitte, Rest). Reine Umformung, rechnet nichts nach.
 */
export function baueDruckSeiten(monate: readonly RasterMonat[]): DruckSeite[] {
  return monate.map((monat) => {
    const tage: DruckTag[] = [];
    for (const zelle of monat.zellen) {
      if (!zelle) {
        continue;
      }
      tage.push({
        tag: zelle.tag,
        wochentag: WOCHENTAGE[zelle.wochentag]!,
        wochenende: zelle.wochenende,
        diensttag: zelle.diensttag,
        eintraege: zelle.eintraege.map((e) => ({
          art: e.art,
          text: druckText(e),
          zeit: e.zeit,
          dienstabend: e.dienstabend,
        })),
      });
    }
    const mitte = Math.ceil(tage.length / 2);
    const teile = [tage.slice(0, mitte), tage.slice(mitte)];
    return {
      monat: MONATSNAMEN[monat.index]!,
      haelften: teile.map((teil) => ({
        bereich: `${teil[0]!.tag}. bis ${teil.at(-1)!.tag}.`,
        tage: teil,
      })),
    };
  });
}
