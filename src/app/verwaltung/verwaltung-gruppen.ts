/**
 * Gruppierung der Verwaltungsaufgaben. Einzige Quelle für die Verwaltungs-Startseite und den
 * Zweig „Verwaltung“ im Seitenmenü, damit beide nicht auseinanderlaufen.
 */
export interface VerwaltungEintrag {
  titel: string;
  icon: string;
  ziel: string;
  /** Beschriftung der Aktionszeile der Karte. */
  aktion: string;
  beschreibung: string;
}

export interface VerwaltungGruppe {
  id: string;
  titel: string;
  icon: string;
  beschreibung: string;
  eintraege: readonly VerwaltungEintrag[];
}

export const VERWALTUNG_GRUPPEN: readonly VerwaltungGruppe[] = [
  {
    id: 'zugang',
    titel: 'Zugang und System',
    icon: 'tune',
    beschreibung: 'Rollen, Betriebseinstellungen und Formulare.',
    eintraege: [
      {
        titel: 'Benutzerverwaltung',
        icon: 'manage_accounts',
        ziel: '/verwaltung/benutzer',
        aktion: 'Benutzerverwaltung öffnen',
        beschreibung: 'Rollen vergeben.',
      },
      {
        titel: 'Systemkonfiguration',
        icon: 'settings',
        ziel: '/verwaltung/systemkonfiguration',
        aktion: 'Systemkonfiguration öffnen',
        beschreibung: 'Mailempfänger, Kilometer-Ampel, Organisationsdaten und Vorgänge.',
      },
      {
        titel: 'Dokumentvorlagen',
        icon: 'description',
        ziel: '/verwaltung/dokumentvorlagen',
        aktion: 'Dokumentvorlagen öffnen',
        beschreibung: 'Word- und PDF-Formulare hinterlegen, die die App ausfüllt.',
      },
    ],
  },
  {
    id: 'einsatzplanung',
    titel: 'Einsatzplanung',
    icon: 'groups',
    beschreibung: 'Vorlagen und Stammdaten für PEP und Aufbau.',
    eintraege: [
      {
        titel: 'Einsatz-Vorlagen',
        icon: 'library_books',
        ziel: '/verwaltung/einsatz-vorlagen',
        aktion: 'Vorlagen öffnen',
        beschreibung: 'PEP- und Aufbau-Vorlagen anlegen und pflegen.',
      },
      {
        titel: 'Lager und Artikel',
        icon: 'warehouse',
        ziel: '/verwaltung/einsatz-stammdaten',
        aktion: 'Stammdaten öffnen',
        beschreibung: 'Lager, Artikelkatalog und Kisten für den Aufbau.',
      },
      {
        titel: 'Packliste importieren',
        icon: 'upload_file',
        ziel: '/verwaltung/packliste-import',
        aktion: 'Excel-Datei übernehmen',
        beschreibung: 'Aus einer Excel-Packliste eine Aufbau-Vorlage machen.',
      },
    ],
  },
  {
    id: 'fahrzeuge-material',
    titel: 'Fahrzeuge und Material',
    icon: 'local_shipping',
    beschreibung: 'Stammdaten und Soll-Listen des Fuhrparks und der Materialverwaltung.',
    eintraege: [
      {
        titel: 'Fahrzeuge importieren',
        icon: 'upload_file',
        ziel: '/verwaltung/fahrzeuge-import',
        aktion: 'Import öffnen',
        beschreibung: 'Viele Fahrzeuge aus einer CSV-Datei anlegen.',
      },
      {
        titel: 'Prüfvorlagen',
        icon: 'checklist',
        ziel: '/verwaltung/pruefvorlagen',
        aktion: 'Prüfvorlagen öffnen',
        beschreibung: 'Soll-Listen für den Fahrzeugcheck.',
      },
    ],
  },
  {
    id: 'kalender',
    titel: 'Kalender',
    icon: 'calendar_month',
    beschreibung: 'Einmalige Datenübernahme in den Kalender.',
    eintraege: [
      {
        titel: 'Kalender aus Excel übernehmen',
        icon: 'event_note',
        ziel: '/verwaltung/kalender-migration',
        aktion: 'Übernahme öffnen',
        beschreibung: 'Einmalige Übernahme in den leeren Kalender.',
      },
    ],
  },
];
