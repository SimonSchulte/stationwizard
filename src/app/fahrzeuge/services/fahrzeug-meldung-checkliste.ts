import { Einstellungen } from '../../systemkonfiguration/models/systemkonfiguration.model';
import { MeldungsArt } from '../models/fahrzeug-meldung.model';

/**
 * Reine Berechnung der Checkliste einer An- oder Abmeldung. Die Seite hält nur den Zustand
 * (was ist abgehakt, wurde gesendet, ist das Fahrzeug kritisch) und lässt hier ableiten, welche
 * Schritte in welcher Reihenfolge anstehen.
 *
 * Abmeldung: Status 6 drücken, E-Mails versenden, entscheiden „kritisches Fahrzeug?“ und bei Ja
 * telefonisch die LvD gGmbH informieren. Anmeldung: Status 1 und Status 2 geben, E-Mails versenden.
 */

export type SchrittId =
  'status-6' | 'status-1' | 'status-2' | 'versand' | 'kritisch' | 'telefon-lvd';

/** `abhaken` tut die Person von Hand, `versand` löst die Anwendung aus, `entscheidung` ist Ja/Nein. */
export type SchrittArt = 'abhaken' | 'versand' | 'entscheidung';

export interface Schritt {
  id: SchrittId;
  art: SchrittArt;
  titel: string;
  erledigt: boolean;
}

export interface ChecklistenZustand {
  abgehakt: ReadonlySet<SchrittId>;
  /** Der Worker hat den Versand bestätigt. */
  versendet: boolean;
  /** `null`, solange nicht entschieden. */
  kritisch: boolean | null;
}

export function baueCheckliste(art: MeldungsArt, zustand: ChecklistenZustand): Schritt[] {
  const abgehakt = (id: SchrittId): boolean => zustand.abgehakt.has(id);
  const versand: Schritt = {
    id: 'versand',
    art: 'versand',
    titel: 'E-Mails versenden',
    erledigt: zustand.versendet,
  };

  if (art === 'anmeldung') {
    return [
      { id: 'status-1', art: 'abhaken', titel: 'Status 1 geben', erledigt: abgehakt('status-1') },
      { id: 'status-2', art: 'abhaken', titel: 'Status 2 geben', erledigt: abgehakt('status-2') },
      versand,
    ];
  }

  const schritte: Schritt[] = [
    { id: 'status-6', art: 'abhaken', titel: 'Status 6 drücken', erledigt: abgehakt('status-6') },
    versand,
    {
      id: 'kritisch',
      art: 'entscheidung',
      titel: 'Kritisches Fahrzeug?',
      erledigt: zustand.kritisch !== null,
    },
  ];
  if (zustand.kritisch === true) {
    schritte.push({
      id: 'telefon-lvd',
      art: 'abhaken',
      titel: 'Telefonische Meldung an die LvD gGmbH',
      erledigt: abgehakt('telefon-lvd'),
    });
  }
  return schritte;
}

export function istAbgeschlossen(schritte: readonly Schritt[]): boolean {
  return schritte.every((schritt) => schritt.erledigt);
}

export interface MeldungsStelle {
  name: string;
  adressen: string[];
}

function adressenAus(wert: string): string[] {
  return wert
    .split(',')
    .map((adresse) => adresse.trim())
    .filter((adresse) => adresse !== '');
}

/**
 * Die Stellen in der Reihenfolge der Meldung. Spiegelt `meldungsStellen()` im Worker (der
 * tatsächlich entscheidet, wer die Mail bekommt); hier dient es nur der Vorschau vor dem Versand.
 */
export function meldungsStellen(einstellungen: Einstellungen): MeldungsStelle[] {
  return [
    {
      name: 'Amt für Bevölkerungsschutz',
      adressen: adressenAus(einstellungen.meldungAmtEmpfaenger),
    },
    {
      name: 'Leitstelle Bielefeld',
      adressen: adressenAus(einstellungen.meldungLeitstelleEmpfaenger),
    },
    { name: 'LvD gGmbH', adressen: adressenAus(einstellungen.meldungLvdEmpfaenger) },
    { name: 'ASB Einsatzzentrale', adressen: adressenAus(einstellungen.meldungAsbEmpfaenger) },
  ];
}
