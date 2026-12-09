/**
 * An- und Abmeldung eines Fahrzeugs. Der Status am Funkgerät (6 beziehungsweise 1 und 2) wird
 * außerhalb der Anwendung gegeben; die Anwendung führt per Checkliste dorthin und versendet die
 * E-Mails an die in der Systemkonfiguration hinterlegten Stellen.
 */

export type MeldungsArt = 'abmeldung' | 'anmeldung';

export const MELDUNGS_ARTEN: readonly MeldungsArt[] = ['abmeldung', 'anmeldung'];

/** Quittung eines tatsächlich ausgeführten Versands. */
export interface MeldungsQuittung {
  art: MeldungsArt;
  /** Namen der Stellen, an die gesendet wurde. */
  gesendetAn: string[];
  /** Stellen ohne hinterlegte Adresse; sie haben nichts bekommen. */
  ohneAdresse: string[];
  gesendetAm: string;
  gesendetVon: string;
  versandweg: string;
}
