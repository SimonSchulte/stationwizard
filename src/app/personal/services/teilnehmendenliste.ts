import type { HiorgPerson } from '../../kern/hiorg/hiorg-personal.service';
import { passtZuGruppen } from '../../kern/hiorg/gruppen';

/**
 * Auswahl und Seitenaufteilung der Teilnehmendenliste und des Alarmierungsnachweises. PDF und
 * Word-Datei entstehen aus denselben Seiten, damit Nummern und Seitenzahlen übereinstimmen.
 */
export type ListenArt = 'teilnehmendenliste' | 'alarmierungsnachweis';

export const LISTEN_TITEL: Readonly<Record<ListenArt, string>> = {
  teilnehmendenliste: 'Teilnehmendenliste',
  alarmierungsnachweis: 'Alarmierungsnachweis',
};

/** Vorausgewählte HiOrg-Gruppe. */
export const STANDARD_GRUPPE = 'OV Bielefeld';

/** Funktionskonten in HiOrg, die keine Personen sind; sie stehen nie auf einer Liste. */
const AUSGESCHLOSSEN: readonly string[] = ['efd einsatzleiter', 'heda schnittstelle'];

/** Angaben des Kopfblocks, alle optional; `datum` ist bereits für die Anzeige formatiert. */
export interface ListenKopf {
  veranstaltung: string;
  thema: string;
  ort: string;
  datum: string;
  zeit: string;
  leitung: string;
}

export interface ListenZeile {
  nr: number;
  name: string;
  vorname: string;
  funktion: string;
}

/** Zeilen neben dem Kopfblock, wie im Formular. */
export const ZEILEN_ERSTE_SEITE = 16;
/** Seiten ohne Kopfblock; eine Zeile Reserve, damit Word nicht selbst umbricht. */
export const ZEILEN_FOLGESEITE = 19;

function vergleichsform(text: string): string {
  return text
    .replace(/[,\s]+/g, ' ')
    .trim()
    .toLocaleLowerCase('de');
}

/** Gilt unabhängig davon, in welchem der beiden Namensfelder HiOrg die Bezeichnung führt. */
export function istAusgeschlossen(person: Pick<HiorgPerson, 'vorname' | 'nachname'>): boolean {
  return (
    AUSGESCHLOSSEN.includes(vergleichsform(`${person.vorname} ${person.nachname}`)) ||
    AUSGESCHLOSSEN.includes(vergleichsform(`${person.nachname} ${person.vorname}`))
  );
}

/** Die vorausgewählte Gruppe in der Schreibweise von HiOrg, sofern es sie gibt. */
export function standardGruppeFinden(gruppen: readonly string[]): string | undefined {
  return gruppen.find((gruppe) => vergleichsform(gruppe) === vergleichsform(STANDARD_GRUPPE));
}

/**
 * Alle Personen aus mindestens einer gewählten Gruppe, nach Nachname und Vorname. Ohne gewählte
 * Gruppe ist die Liste leer – anders als beim Gruppenfilter der Übersicht, der dann alle zeigt.
 */
export function teilnehmendeAuswaehlen(
  personen: readonly HiorgPerson[],
  gruppen: readonly string[],
): HiorgPerson[] {
  if (gruppen.length === 0) return [];
  return personen
    .filter((person) => passtZuGruppen(person.gruppen, gruppen) && !istAusgeschlossen(person))
    .sort(
      (a, b) =>
        a.nachname.trim().localeCompare(b.nachname.trim(), 'de') ||
        a.vorname.trim().localeCompare(b.vorname.trim(), 'de'),
    );
}

/** Eine gewählte Gruppe der Person für die Spalte „Funktion“; die Standardgruppe geht vor. */
export function funktionAusGruppe(
  person: Pick<HiorgPerson, 'gruppen'>,
  gewaehlt: readonly string[],
): string {
  const treffer = person.gruppen
    .map((gruppe) => gruppe.trim())
    .filter((gruppe) => gewaehlt.includes(gruppe));
  return standardGruppeFinden(treffer) ?? treffer[0] ?? '';
}

/**
 * Verteilt die Personen auf Seiten: die erste mit Kopfblock, danach Folgeseiten nur mit Tabelle.
 * Die letzte Namensseite wird aufgefüllt, dahinter folgt immer eine leere Seite; die Nummern
 * zählen über alle Zeilen hinweg weiter.
 */
export function seitenAufteilen(personen: readonly Omit<ListenZeile, 'nr'>[]): ListenZeile[][] {
  const weitere = Math.max(0, personen.length - ZEILEN_ERSTE_SEITE);
  const folgeseiten = Math.ceil(weitere / ZEILEN_FOLGESEITE) + 1;
  const groessen = [
    ZEILEN_ERSTE_SEITE,
    ...Array.from({ length: folgeseiten }, () => ZEILEN_FOLGESEITE),
  ];
  let nr = 0;
  return groessen.map((groesse) =>
    Array.from({ length: groesse }, () => {
      const person = personen[nr] ?? { name: '', vorname: '', funktion: '' };
      nr += 1;
      return { nr, ...person };
    }),
  );
}
