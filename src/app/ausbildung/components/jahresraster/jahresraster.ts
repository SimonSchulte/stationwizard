import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MONATSNAMEN } from '../../../kern/kalender/datum';
import { KATEGORIE_FARBEN } from '../../data/kategorien';
import { HiorgAbgleich } from '../../services/hiorg-abgleich';
import {
  RasterEintrag,
  RasterFilterArt,
  RasterZelle,
  baueJahresraster,
} from '../../services/jahresraster';
import { WochenZeile } from '../../services/plan-raster';

const WOCHENTAG_BUCHSTABE = ['S', 'M', 'D', 'M', 'D', 'F', 'S'] as const;
/** So viele Einträge zeigt eine Zelle selbst; weitere stehen im Tooltip („+n“). */
const MAX_PRO_ZELLE = 2;

interface FilterOption {
  readonly art: RasterFilterArt;
  readonly text: string;
}

const FILTER: readonly FilterOption[] = [
  { art: 'plan', text: 'Plan' },
  { art: 'dienst', text: 'HiOrg-Dienste' },
  { art: 'veranstaltung', text: 'HiOrg-Veranstaltungen' },
  { art: 'feiertag', text: 'Feiertage' },
];

/**
 * Jahresansicht „Alle Termine“: zwölf Monate nebeneinander, 31 Tage untereinander. Zeigt neben den
 * Plantermin-Themen auch die Einträge aus dem HiOrg-Kalenderfeed und Feiertage. Rein darstellend:
 * ein Klick meldet das Datum, der Jahresplan öffnet dann den Monat. Der Filter ist reiner
 * Sitzungszustand.
 */
@Component({
  selector: 'app-jahresraster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatChipsModule, MatIconModule],
  templateUrl: './jahresraster.html',
  styleUrl: './jahresraster.less',
})
export class Jahresraster {
  /** Alle Wochen des Jahres, ungefiltert. */
  readonly wochen = input.required<readonly WochenZeile[]>();
  readonly abgleich = input.required<HiorgAbgleich>();
  readonly heute = input.required<string>();
  /** Das HiOrg-Fenster ist (noch) nicht geladen: der Hinweis nennt, dass nur der Plan zu sehen ist. */
  readonly hiorgFehlt = input(false);

  readonly tagGewaehlt = output<string>();

  protected readonly filterOptionen = FILTER;
  protected readonly ausgeblendet = signal<ReadonlySet<RasterFilterArt>>(new Set());
  protected readonly tage = Array.from({ length: 31 }, (_, i) => i + 1);

  protected readonly raster = computed(() =>
    baueJahresraster(this.wochen(), this.abgleich(), { ausgeblendet: this.ausgeblendet() }),
  );
  protected readonly kopf = computed(() =>
    this.raster().monate.map((monat) => ({
      index: monat.index,
      kurz: MONATSNAMEN[monat.index]!.slice(0, 3).toUpperCase(),
      ungerade: monat.index % 2 === 0,
      laufend: this.heute().slice(5, 7) === String(monat.index + 1).padStart(2, '0'),
    })),
  );
  protected readonly zeilen = computed(() => {
    const monate = this.raster().monate;
    const heute = this.heute();
    return this.tage.map((tag) => ({
      tag,
      zellen: monate.map((monat) => {
        const zelle = monat.zellen[tag - 1] ?? null;
        return zelle ? this.zelleDarstellen(zelle, monat.index, heute) : null;
      }),
    }));
  });

  protected istAktiv(art: RasterFilterArt): boolean {
    return !this.ausgeblendet().has(art);
  }

  protected filterGeaendert(art: RasterFilterArt, aktiv: boolean): void {
    this.ausgeblendet.update((alt) => {
      const neu = new Set(alt);
      if (aktiv) {
        neu.delete(art);
      } else {
        neu.add(art);
      }
      return neu;
    });
  }

  protected kategorieFarbe(eintrag: RasterEintrag): string {
    return KATEGORIE_FARBEN[eintrag.kategorie];
  }

  protected beschriftung(eintrag: RasterEintrag): string {
    if (eintrag.art === 'luecke') {
      return 'Lücke';
    }
    return eintrag.titel;
  }

  private zelleDarstellen(zelle: RasterZelle, monatIndex: number, heute: string) {
    const sichtbar = zelle.eintraege.slice(0, MAX_PRO_ZELLE);
    const rest = zelle.eintraege.length - sichtbar.length;
    const monatName = MONATSNAMEN[monatIndex]!;
    const beschreibung = zelle.eintraege.map((eintrag) => this.tooltipZeile(eintrag));
    return {
      datum: zelle.datum,
      wochenende: zelle.wochenende,
      heute: zelle.datum === heute,
      buchstabe: WOCHENTAG_BUCHSTABE[zelle.wochentag]!,
      sichtbar,
      rest,
      ungerade: monatIndex % 2 === 0,
      titel: `${zelle.tag}. ${monatName}${zelle.feiertag ? ` (${zelle.feiertag})` : ''}${
        beschreibung.length ? `: ${beschreibung.join('; ')}` : ''
      }`,
    };
  }

  private tooltipZeile(eintrag: RasterEintrag): string {
    const art =
      eintrag.art === 'dienst'
        ? 'HiOrg-Dienst'
        : eintrag.art === 'veranstaltung'
          ? 'HiOrg-Veranstaltung'
          : eintrag.art === 'feiertag'
            ? 'Feiertag'
            : '';
    const bis = eintrag.bis ? `, bis ${Number(eintrag.bis.slice(8, 10))}.` : '';
    const abweichung = eintrag.abweichung ? ' (HiOrg-Name weicht ab)' : '';
    return `${art ? `${art} ` : ''}${this.beschriftung(eintrag)}${bis}${abweichung}`;
  }
}
