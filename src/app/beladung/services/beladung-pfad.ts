import { AufbauHerkunft } from '../../einsatz/models/aufbau.model';
import { BeladungInhalt } from '../models/beladung.model';

/**
 * Pfad Fahrzeugtyp › Wagen › Kiste: wo ein Artikel auf einem Fahrzeug liegt. Der Aufbau nennt ihn als Herkunft
 * statt eines Lagers; Namen werden beim Anzeigen und Drucken aus der Beladung und den Kisten-Stammdaten gelesen,
 * nie in den Aufbau kopiert.
 */

export interface BeladungFuerPfad {
  id: string;
  titel: string;
  inhalt: BeladungInhalt;
}

/** Eine wählbare Herkunft mit ihrem Pfadtext. */
export interface HerkunftsZiel {
  schluessel: string;
  herkunft: AufbauHerkunft;
  text: string;
}

export const FEHLENDE_HERKUNFT = '(Herkunft fehlt)';

/** Schlüssel einer Herkunft für Auswahlfelder und Gruppen. */
export function herkunftSchluessel(herkunft: AufbauHerkunft): string {
  return `${herkunft.beladungId}/${herkunft.wagenId}/${herkunft.kisteId ?? '-'}`;
}

function pfadText(
  titel: string,
  nummer: number,
  wagenName: string,
  kisteName: string | null,
): string {
  const wagen = `${titel} › Wagen ${nummer}, ${wagenName}`;
  return kisteName === null ? wagen : `${wagen} › ${kisteName}`;
}

/**
 * Alle Herkünfte, die sich wählen lassen: je Beladung jeder Wagen und jede Kiste auf einem Wagen, nach Titel,
 * Wagennummer und Kistenreihenfolge.
 */
export function herkunftsZiele(
  beladungen: readonly BeladungFuerPfad[],
  kistenName: (kisteId: string) => string,
): HerkunftsZiel[] {
  const ziele: HerkunftsZiel[] = [];
  const sortiert = [...beladungen].sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
  for (const beladung of sortiert) {
    beladung.inhalt.wagen.forEach((wagen, index) => {
      const nummer = index + 1;
      const wagenHerkunft: AufbauHerkunft = {
        beladungId: beladung.id,
        wagenId: wagen.id,
        kisteId: null,
      };
      ziele.push({
        schluessel: herkunftSchluessel(wagenHerkunft),
        herkunft: wagenHerkunft,
        text: pfadText(beladung.titel, nummer, wagen.name, null),
      });
      for (const zeile of wagen.kisten) {
        const herkunft: AufbauHerkunft = { ...wagenHerkunft, kisteId: zeile.kisteId };
        ziele.push({
          schluessel: herkunftSchluessel(herkunft),
          herkunft,
          text: pfadText(beladung.titel, nummer, wagen.name, kistenName(zeile.kisteId)),
        });
      }
    });
  }
  return ziele;
}

/** Pfadtext einer Herkunft, oder `null`, wenn es Beladung, Wagen oder Kiste nicht mehr gibt. */
export function herkunftText(
  herkunft: AufbauHerkunft,
  beladungen: readonly BeladungFuerPfad[],
  kistenName: (kisteId: string) => string,
): string | null {
  const beladung = beladungen.find((b) => b.id === herkunft.beladungId);
  const index = beladung?.inhalt.wagen.findIndex((w) => w.id === herkunft.wagenId) ?? -1;
  const wagen = beladung && index >= 0 ? beladung.inhalt.wagen[index] : undefined;
  if (!beladung || !wagen) return null;
  if (herkunft.kisteId === null) return pfadText(beladung.titel, index + 1, wagen.name, null);
  if (!wagen.kisten.some((k) => k.kisteId === herkunft.kisteId)) return null;
  return pfadText(beladung.titel, index + 1, wagen.name, kistenName(herkunft.kisteId));
}
