import { AufbauHerkunft } from '../../einsatz/models/aufbau.model';
import { BeladungFach, BeladungInhalt, BeladungWagen } from '../models/beladung.model';

/**
 * Pfad Fahrzeugtyp › Wagen oder Fach › Kiste: wo ein Artikel auf einem Fahrzeug liegt. Der Aufbau nennt ihn als Herkunft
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

type Einheitsart = 'Wagen' | 'Fach';

function pfadText(
  titel: string,
  art: Einheitsart,
  nummer: number,
  wagenName: string,
  kisteName: string | null,
): string {
  const wagen = `${titel} › ${art} ${nummer}, ${wagenName}`;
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
    const einheiten = [
      ...beladung.inhalt.wagen.map((e) => ({ art: 'Wagen' as const, e })),
      ...beladung.inhalt.faecher.map((e) => ({ art: 'Fach' as const, e })),
    ];
    const zaehler = { Wagen: 0, Fach: 0 };
    for (const { art, e: wagen } of einheiten) {
      const nummer = ++zaehler[art];
      const wagenHerkunft: AufbauHerkunft = {
        beladungId: beladung.id,
        wagenId: wagen.id,
        kisteId: null,
      };
      ziele.push({
        schluessel: herkunftSchluessel(wagenHerkunft),
        herkunft: wagenHerkunft,
        text: pfadText(beladung.titel, art, nummer, wagen.name, null),
      });
      for (const zeile of wagen.kisten) {
        const herkunft: AufbauHerkunft = { ...wagenHerkunft, kisteId: zeile.kisteId };
        ziele.push({
          schluessel: herkunftSchluessel(herkunft),
          herkunft,
          text: pfadText(beladung.titel, art, nummer, wagen.name, kistenName(zeile.kisteId)),
        });
      }
    }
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
  if (!beladung) return null;
  let art: Einheitsart = 'Wagen';
  let index = beladung.inhalt.wagen.findIndex((w) => w.id === herkunft.wagenId);
  let wagen: BeladungWagen | BeladungFach | undefined =
    index >= 0 ? beladung.inhalt.wagen[index] : undefined;
  if (!wagen) {
    art = 'Fach';
    index = beladung.inhalt.faecher.findIndex((f) => f.id === herkunft.wagenId);
    wagen = index >= 0 ? beladung.inhalt.faecher[index] : undefined;
  }
  if (!wagen) return null;
  if (herkunft.kisteId === null) return pfadText(beladung.titel, art, index + 1, wagen.name, null);
  if (!wagen.kisten.some((k) => k.kisteId === herkunft.kisteId)) return null;
  return pfadText(beladung.titel, art, index + 1, wagen.name, kistenName(herkunft.kisteId));
}
