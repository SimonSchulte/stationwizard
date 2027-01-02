import {
  FUEHRERSCHEIN_ROLLEN,
  MATERIAL_ROLLEN,
  VORGANG_ROLLEN,
  type Einstellungen,
} from './models/systemkonfiguration.model';

/** Ein Empfängerfeld einer E-Mail-Art. */
export interface MailEmpfaenger {
  feld: keyof Einstellungen;
  /** Beschriftung des Eingabefelds. */
  label: string;
  /** Kurzform in der Übersicht der Karte. */
  kurz: string;
  platzhalter: string;
  hinweis?: string;
  /** Mehrere Adressen, durch Komma getrennt. */
  mehrere?: boolean;
}

/** Eine E-Mail, die die App verschickt, mit den Einstellungen, die ihren Versand bestimmen. */
export interface MailArt {
  id: string;
  titel: string;
  icon: string;
  beschreibung: string;
  /** Seite, von der aus versendet wird. */
  verwendung: { titel: string; ziel: string };
  empfaenger: readonly MailEmpfaenger[];
  /** Folge eines fehlenden Empfängers. */
  ohneEmpfaenger: { text: string; gesperrt: boolean };
  betreff: keyof Einstellungen;
  betreffHinweis: string;
  versandweg:
    'kmBerichtVersandweg' | 'materialVersandweg' | 'vorgangVersandweg' | 'fuehrerscheinVersandweg';
  /** Änderbar nur mit einer dieser Hauptrollen; ohne Angabe für alle. Durchgesetzt im Worker. */
  rollen?: { erlaubt: readonly string[]; text: string };
}

const NUR_ZUGFUEHRUNG = 'Ändern darf dies nur die Zugführung.';

export const MAIL_ARTEN: readonly MailArt[] = [
  {
    id: 'kilometerbericht',
    titel: 'Kilometerbericht',
    icon: 'speed',
    beschreibung: 'Kilometerstände aller Fahrzeuge.',
    verwendung: { titel: 'Kilometerübersicht', ziel: '/fahrzeuge/kilometer' },
    empfaenger: [
      {
        feld: 'kmBerichtEmpfaenger',
        label: 'Empfängeradresse',
        kurz: 'An',
        platzhalter: 'berichte@example.org',
        hinweis: 'Leer lassen sperrt den Versand.',
      },
    ],
    ohneEmpfaenger: { text: 'Kein Empfänger, Versand gesperrt', gesperrt: true },
    betreff: 'kmBerichtBetreff',
    betreffHinweis: 'Das Datum des Berichts wird automatisch angehängt.',
    versandweg: 'kmBerichtVersandweg',
  },
  {
    id: 'materialberichte',
    titel: 'Materialberichte',
    icon: 'inventory_2',
    beschreibung: 'Bestellschein und Mängelanzeigen; die Empfänger sind beim Senden änderbar.',
    verwendung: { titel: 'Material', ziel: '/material' },
    empfaenger: [
      {
        feld: 'materialBestellscheinEmpfaenger',
        label: 'Bestellschein an',
        kurz: 'Bestellschein',
        platzhalter: 'lager@example.org',
        hinweis: 'Leer lassen: der Empfänger muss dann beim Senden angegeben werden.',
      },
      {
        feld: 'materialMaengelLandEmpfaenger',
        label: 'Mängelanzeige Land an',
        kurz: 'Mängel Land',
        platzhalter: 'land@example.org',
      },
      {
        feld: 'materialMaengelSegEmpfaenger',
        label: 'Mängelanzeige SEG an',
        kurz: 'Mängel SEG',
        platzhalter: 'seg@example.org',
      },
    ],
    ohneEmpfaenger: { text: 'beim Senden angeben', gesperrt: false },
    betreff: 'materialBetreff',
    betreffHinweis: 'Berichtsart, Behälter und Prüftag werden automatisch angehängt.',
    versandweg: 'materialVersandweg',
    rollen: {
      erlaubt: MATERIAL_ROLLEN,
      text: 'Ändern dürfen dies nur die Zugführung und die Gruppenführung Sanität.',
    },
  },
  {
    id: 'schadensmeldung',
    titel: 'Schadens- und Verlustmeldung',
    icon: 'report_problem',
    beschreibung: 'Beim Einreichen lässt sich nur aus diesen Adressen auswählen.',
    verwendung: { titel: 'Vorgänge', ziel: '/vorgaenge' },
    empfaenger: [
      {
        feld: 'vorgangEmpfaenger',
        label: 'Empfänger der Meldung',
        kurz: 'An',
        platzhalter: 'fahrzeugwesen@example.org, zugfuehrung@example.org',
        hinweis: 'Bis zu fünf Adressen, durch Komma getrennt. Leer: Einreichen ist gesperrt.',
        mehrere: true,
      },
    ],
    ohneEmpfaenger: { text: 'Kein Empfänger, Einreichen gesperrt', gesperrt: true },
    betreff: 'vorgangBetreff',
    betreffHinweis: 'Fahrzeug und Kennzeichen werden automatisch angehängt.',
    versandweg: 'vorgangVersandweg',
    rollen: { erlaubt: VORGANG_ROLLEN, text: NUR_ZUGFUEHRUNG },
  },
  {
    id: 'fuehrerscheinkontrollliste',
    titel: 'Führerscheinkontrollliste',
    icon: 'badge',
    beschreibung: 'Liste der geprüften Führerscheine; geht nur an diese Adresse.',
    verwendung: { titel: 'Führerscheine', ziel: '/personal/fuehrerscheine' },
    empfaenger: [
      {
        feld: 'fuehrerscheinEmpfaenger',
        label: 'Empfänger der Führerscheinkontrollliste',
        kurz: 'An',
        platzhalter: 'fuehrerscheine@example.org',
        hinweis: 'Leer lassen sperrt den Versand.',
      },
    ],
    ohneEmpfaenger: { text: 'Kein Empfänger, Versand gesperrt', gesperrt: true },
    betreff: 'fuehrerscheinBetreff',
    betreffHinweis: 'Der Zeitraum wird automatisch angehängt.',
    versandweg: 'fuehrerscheinVersandweg',
    rollen: { erlaubt: FUEHRERSCHEIN_ROLLEN, text: NUR_ZUGFUEHRUNG },
  },
];
