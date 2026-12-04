import { Kiste } from '../../einsatz/models/stammdaten.model';
import { KEIN_SOLL_INHALT } from '../../einsatz/services/aufbau-kistenschilder';
import {
  KistenDruckDaten,
  kistenZeile,
  mengeText,
} from '../../einsatz/services/kisten-pdf-definition';
import { Beladung, BeladungFach, BeladungInhalt } from '../models/beladung.model';
import { kistenSumme } from './beladung-bearbeiten';
import { platzText } from './beladung-platz';

/**
 * Ableitung der drei Zettel aus Beladung und Kisten-Stammdaten (Konzept `docs/konzept-beladung.md`,
 * Abschnitte 2 und 6). Zettel werden nie gespeichert, sondern bei jedem Drucken neu abgeleitet:
 * jede Ebene nennt nur die darunter liegende.
 */

export interface LkwZettel {
  art: 'lkw';
  /** Fahrzeugtyp. */
  titel: string;
  /** Funkrufname und Kennzeichen des gewählten Fahrzeugs, sonst leer. */
  fahrzeug: string;
  stand: string;
  inhalt: BeladungInhalt;
  wagen: { nummer: number; name: string; kisten: number }[];
  /** Fächer des Fahrzeugs, nach den Wagen gelistet. */
  faecher: { nummer: number; name: string; kisten: number }[];
  kistenGesamt: number;
}

export interface WagenZettel {
  art: 'wagen';
  fahrzeugtyp: string;
  nummer: number;
  anzahlWagen: number;
  name: string;
  platzText: string | null;
  stand: string;
  inhalt: BeladungInhalt;
  /** Id des Wagens, der im Grundriss hervorgehoben wird. */
  wagenId: string;
  kisten: { anzahl: number; name: string }[];
  /** Loses Material auf dem Wagen, unter den Kisten gelistet. */
  material: { menge: string; name: string; zusatz: string }[];
  kistenGesamt: number;
}

/** Zettel eines Fachs: Kisten und loses Material, ohne Grundriss. */
export interface FachZettel {
  art: 'fach';
  fahrzeugtyp: string;
  nummer: number;
  anzahlFaecher: number;
  name: string;
  stand: string;
  kisten: { anzahl: number; name: string }[];
  material: { menge: string; name: string; zusatz: string }[];
  kistenGesamt: number;
}

export interface KistenZettel {
  art: 'kiste';
  /** „72 GW BT02 › Wagen 2, Küche“ */
  pfad: string;
  titel: string;
  stand: string;
  zeilen: string[];
  heimatlager: string;
  /** Nur gesetzt, wenn die Kiste in den Stammdaten ohne Inhalt ist. */
  ohneInhalt: boolean;
}

export type BeladungsZettel = LkwZettel | WagenZettel | FachZettel | KistenZettel;

export interface ZettelDaten extends KistenDruckDaten {
  kisten: ReadonlyMap<string, Pick<Kiste, 'name' | 'lagerId' | 'inhalt'>>;
}

export interface ZettelOptionen {
  /** Aufgedrucktes Datum (ISO-Tag). */
  stand: string;
  fahrzeug?: { funkrufname: string; kennzeichen: string } | null;
  arten: { lkw: boolean; wagen: boolean; kisten: boolean; faecher?: boolean };
  /** Nur diese Wagen; ohne Angabe alle. Der LKW-Zettel nennt immer alle Wagen. */
  wagenIds?: readonly string[] | null;
}

const FEHLENDE_KISTE = '(Kiste fehlt)';
const FEHLENDER_ARTIKEL = '(Artikel fehlt)';

/** Einheit (außer „Stück“) und Bemerkung in Klammern: „Liter (frisch)“. */
export function materialZusatz(einheit: string, bemerkung: string): string {
  const e = einheit.trim();
  const b = bemerkung.trim();
  return [e === 'Stück' ? '' : e, b ? `(${b})` : ''].filter((teil) => teil !== '').join(' ');
}

function fahrzeugText(fahrzeug: ZettelOptionen['fahrzeug']): string {
  if (!fahrzeug) return '';
  return [
    fahrzeug.funkrufname ? `Funkrufname ${fahrzeug.funkrufname}` : '',
    fahrzeug.kennzeichen ? `Kennzeichen ${fahrzeug.kennzeichen}` : '',
  ]
    .filter((teil) => teil !== '')
    .join(', ');
}

function kistenZeilen(
  einheit: BeladungFach,
  daten: ZettelDaten,
): { anzahl: number; name: string }[] {
  return einheit.kisten.map((zeile) => ({
    anzahl: zeile.anzahl,
    name: daten.kisten.get(zeile.kisteId)?.name ?? FEHLENDE_KISTE,
  }));
}

function materialZeilen(
  einheit: BeladungFach,
  daten: ZettelDaten,
): { menge: string; name: string; zusatz: string }[] {
  return einheit.material.map((m) => {
    const artikel = m.art === 'artikel' ? daten.artikel.get(m.artikelId) : undefined;
    return {
      menge: mengeText(m.menge),
      name: m.art === 'artikel' ? (artikel?.name ?? FEHLENDER_ARTIKEL) : m.name,
      zusatz: materialZusatz(
        m.art === 'artikel' ? (artikel?.einheit ?? '') : m.einheit,
        m.bemerkung,
      ),
    };
  });
}

/**
 * Leitet die gewünschten Zettel ab. Reihenfolge: LKW-Zettel, Wagen-Zettel in Wagenreihenfolge, danach
 * die Kisten-Zettel je Wagen und je physischer Kiste (`anzahl` Kopien).
 */
export function leiteZettelAb(
  beladung: Pick<Beladung, 'titel' | 'inhalt'>,
  daten: ZettelDaten,
  optionen: ZettelOptionen,
): BeladungsZettel[] {
  const { inhalt, titel } = beladung;
  const auswahl = optionen.wagenIds ? new Set(optionen.wagenIds) : null;
  const gewaehlt = inhalt.wagen
    .map((wagen, index) => ({ wagen, nummer: index + 1 }))
    .filter(({ wagen }) => !auswahl || auswahl.has(wagen.id));
  const zettel: BeladungsZettel[] = [];

  if (optionen.arten.lkw) {
    zettel.push({
      art: 'lkw',
      titel,
      fahrzeug: fahrzeugText(optionen.fahrzeug),
      stand: optionen.stand,
      inhalt,
      wagen: inhalt.wagen.map((wagen, index) => ({
        nummer: index + 1,
        name: wagen.name,
        kisten: kistenSumme(wagen),
      })),
      faecher: inhalt.faecher.map((fach, index) => ({
        nummer: index + 1,
        name: fach.name,
        kisten: kistenSumme(fach),
      })),
      kistenGesamt: [...inhalt.wagen, ...inhalt.faecher].reduce(
        (summe, einheit) => summe + kistenSumme(einheit),
        0,
      ),
    });
  }

  if (optionen.arten.wagen) {
    for (const { wagen, nummer } of gewaehlt) {
      zettel.push({
        art: 'wagen',
        fahrzeugtyp: titel,
        nummer,
        anzahlWagen: inhalt.wagen.length,
        name: wagen.name,
        platzText: platzText(wagen.platz, inhalt.ladeflaeche),
        stand: optionen.stand,
        inhalt,
        wagenId: wagen.id,
        kisten: kistenZeilen(wagen, daten),
        material: materialZeilen(wagen, daten),
        kistenGesamt: kistenSumme(wagen),
      });
    }
  }

  if (optionen.arten.faecher ?? true) {
    inhalt.faecher.forEach((fach, index) => {
      zettel.push({
        art: 'fach',
        fahrzeugtyp: titel,
        nummer: index + 1,
        anzahlFaecher: inhalt.faecher.length,
        name: fach.name,
        stand: optionen.stand,
        kisten: kistenZeilen(fach, daten),
        material: materialZeilen(fach, daten),
        kistenGesamt: kistenSumme(fach),
      });
    });
  }

  if (optionen.arten.kisten) {
    const einheiten = [
      ...gewaehlt.map(({ wagen, nummer }) => ({
        einheit: wagen,
        pfad: `${titel} › Wagen ${nummer}, ${wagen.name}`,
      })),
      ...inhalt.faecher.map((fach, index) => ({
        einheit: fach,
        pfad: `${titel} › Fach ${index + 1}, ${fach.name}`,
      })),
    ];
    for (const { einheit: wagen, pfad } of einheiten) {
      for (const zeile of wagen.kisten) {
        const kiste = daten.kisten.get(zeile.kisteId);
        const positionen = kiste?.inhalt ?? [];
        const einzel: KistenZettel = {
          art: 'kiste',
          pfad,
          titel: kiste?.name ?? FEHLENDE_KISTE,
          stand: optionen.stand,
          zeilen:
            positionen.length === 0
              ? [KEIN_SOLL_INHALT]
              : positionen.map((position) => kistenZeile(position, daten)),
          heimatlager: (kiste?.lagerId && daten.lager.get(kiste.lagerId)?.name) || '',
          ohneInhalt: positionen.length === 0,
        };
        for (let kopie = 0; kopie < zeile.anzahl; kopie++) zettel.push(einzel);
      }
    }
  }
  return zettel;
}
