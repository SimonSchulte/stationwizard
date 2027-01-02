/**
 * Betriebseinstellungen aus `GET /api/systemkonfiguration`. Hier stehen
 * ausschließlich Werte, die in der Oberfläche gesetzt werden – niemals
 * Zugangsdaten: Absenderadresse und API-Token bleiben Secrets am Worker und
 * erscheinen bewusst in keiner Antwort (siehe CLAUDE.md, "Worker und
 * Zugangsschutz").
 */

export type Versandweg = 'email-routing' | 'resend';

export const VERSANDWEGE: readonly Versandweg[] = ['email-routing', 'resend'];

export const VERSANDWEG_LABEL: Readonly<Record<Versandweg, string>> = {
  'email-routing': 'Cloudflare Email Routing',
  resend: 'Mail-API (Resend)',
};

/**
 * Warum ein Weg nicht benutzbar sein kann. Beide Hinweise beschreiben eine
 * Einrichtung außerhalb dieser Anwendung; die Oberfläche benennt das ehrlich,
 * statt den Versand erst beim Absenden scheitern zu lassen.
 */
export const VERSANDWEG_HINWEIS: Readonly<Record<Versandweg, string>> = {
  'email-routing':
    'Die Empfängeradresse muss in Cloudflare Email Routing als Zieladresse bestätigt sein, ' +
    'und der Worker braucht das send_email-Binding.',
  resend: 'Der Worker braucht ein hinterlegtes API-Token des Anbieters.',
};

export interface Einstellungen {
  /** Leer heißt: noch nicht festgelegt, der Versand ist dann gesperrt. */
  kmBerichtEmpfaenger: string;
  kmBerichtVersandweg: Versandweg;
  kmBerichtBetreff: string;
  /**
   * Ampel-Schwellenwerte der Kilometerübersicht in Monaten Puffer (siehe
   * `ermittleKilometerAmpel` in `fahrzeuge/services/kilometer-soll.ts`):
   * grün bleibt es, solange die Rest-km beim Mindesttempo der verbleibenden
   * Monate zzgl. dieses Puffers noch erreichbar sind.
   */
  kmAmpelSchwellenwertGelbMonate: number;
  /** Ab diesem Puffer in Monaten wird die Ampel rot statt gelb. */
  kmAmpelSchwellenwertRotMonate: number;
  /**
   * Standardempfänger der Materialberichte. Sie sind im Sendedialog vorbelegt
   * und dort überschreibbar; ändern darf sie serverseitig nur die Zugführung
   * oder die Gruppenführung Sanität (`worker/src/systemkonfiguration.ts`).
   */
  materialBestellscheinEmpfaenger: string;
  materialMaengelLandEmpfaenger: string;
  materialMaengelSegEmpfaenger: string;
  materialVersandweg: Versandweg;
  materialBetreff: string;
  /**
   * Organisationsstammdaten für Formulare (Ehrungsantrag). Ändern darf sie serverseitig nur die
   * Zugführung.
   */
  organisationLandesverband: string;
  organisationRegionalverband: string;
  /** Ortsverein auf den Kalenderdrucken (Aushang); leer heißt ohne Hinweis. */
  organisationOrtsverein: string;
  /** Verantwortliche Person auf dem Aushang der Kalenderdrucke; leer heißt „N.N.“. */
  aushangVerantwortlicher: string;
  /** Einheit, mit der die Schadens- und Verlustmeldung vorbelegt wird. */
  vorgangEinheit: string;
  /** Empfänger der gesendeten Meldung, mehrere durch Komma getrennt; leer heißt nicht festgelegt. */
  vorgangEmpfaenger: string;
  vorgangVersandweg: Versandweg;
  vorgangBetreff: string;
  /** Empfänger der Führerscheinkontrollliste; leer heißt nicht festgelegt, der Versand ist gesperrt. */
  fuehrerscheinEmpfaenger: string;
  fuehrerscheinVersandweg: Versandweg;
  fuehrerscheinBetreff: string;
}

/**
 * Hauptrollen, die die Materialeinstellungen ändern dürfen. Reine
 * Einblendregel – durchgesetzt wird sie im Worker.
 */
export const MATERIAL_ROLLEN: readonly string[] = ['zugfuehrung', 'gruppenfuehrung-sanitaet'];

/** Hauptrollen, die die Organisationsstammdaten ändern dürfen; Einblendregel wie oben. */
export const ORGANISATION_ROLLEN: readonly string[] = ['zugfuehrung'];

/** Hauptrollen, die die Einstellungen der Vorgänge ändern dürfen; Einblendregel wie oben. */
export const VORGANG_ROLLEN: readonly string[] = ['zugfuehrung'];

/** Hauptrollen, die den Versand der Führerscheinkontrollliste ändern dürfen; Einblendregel wie oben. */
export const FUEHRERSCHEIN_ROLLEN: readonly string[] = ['zugfuehrung'];

/** Ob ein Versandweg am Worker tatsächlich eingerichtet ist. */
export interface VersandwegStatus {
  weg: Versandweg;
  verfuegbar: boolean;
}

export interface Systemkonfiguration {
  einstellungen: Einstellungen;
  versandwege: VersandwegStatus[];
}
