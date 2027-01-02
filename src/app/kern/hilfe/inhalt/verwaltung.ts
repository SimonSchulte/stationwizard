import type { HilfeKapitel } from '../hilfe.model';

export const VERWALTUNG = {
  verwaltung: {
    titel: 'Verwaltung im Überblick',
    icon: 'settings',
    bereich: 'Verwaltung',
    seite: '/verwaltung',
    einleitung:
      'Einstellungen, Vorlagen, Stammdaten und einmalige Importe. Die meisten Aufgaben stehen allen angemeldeten Personen offen, einige Einstellungen nur bestimmten Rollen.',
    abschnitte: {
      'qr-boegen': {
        titel: 'QR-Übersichtsbögen',
        bloecke: [
          'Ein PDF mit den Kilometer-Codes aller Fahrzeuge, sichtbar für Zug- und Gruppenführung.',
          {
            punkte: [
              '**Ohne Anmeldung**: zum Aushängen. Jede Person kann melden, die Meldung wird freigegeben.',
              '**Mit Anmeldung**: Ablesungen gelten sofort.',
            ],
          },
          {
            hinweis:
              'Die Codes ohne Anmeldung sind Zugangsmerkmale. Nach **Code erneuern** an einem Fahrzeug muss auch der Bogen neu gedruckt werden.',
          },
        ],
      },
    },
    siehe: ['rollen', 'fahrzeugakte/qr-codes'],
  },
  benutzer: {
    titel: 'Benutzerverwaltung',
    icon: 'manage_accounts',
    bereich: 'Verwaltung',
    seite: '/verwaltung/benutzer',
    einleitung: 'Hier vergibst du Rollen an Personen, die sich schon einmal angemeldet haben.',
    abschnitte: {
      rollen: {
        titel: 'Rolle vergeben',
        bloecke: [
          'Wähle Hauptrolle und Sonderrollen und bestätige mit **Übernehmen**. Die Zugführung schließt beide Sonderrollen ein. „Verwaltungshelfer“ und „Sanitätsdienste“ sind vorgemerkt und schalten derzeit noch nichts frei.',
        ],
      },
      freischalten: {
        titel: 'Neue Person freischalten',
        bloecke: [
          {
            schritte: [
              'In der Google-Cloud-Konsole unter „Zielgruppe“ freischalten; der Link steht auf der Seite.',
              'In der Zugriffsliste von Cloudflare Access ergänzen.',
              'Die Person meldet sich einmal an. Danach erscheint sie hier.',
            ],
          },
          'Den Zugang entziehst du in Cloudflare Access; eine Rolle zu entfernen sperrt niemanden aus.',
        ],
      },
    },
    siehe: ['rollen'],
  },
  systemkonfiguration: {
    titel: 'Systemkonfiguration',
    icon: 'tune',
    bereich: 'Verwaltung',
    seite: '/verwaltung/systemkonfiguration',
    einleitung:
      'Betriebseinstellungen für alle. Zugangsdaten wie das Kennwort des Mailversands stehen bewusst nicht hier, sondern nur auf dem Server.',
    abschnitte: {
      email: {
        titel: 'E-Mail',
        bloecke: [
          'Jede E-Mail-Art hat eine Karte mit Empfänger, Betreff und Versandweg; eine rote Zeile zeigt, was für den Versand noch fehlt. Mit **Bearbeiten** öffnest du die Felder, übernommen werden sie erst mit **Speichern** am unteren Rand. Ein Versandweg mit dem Zusatz „nicht eingerichtet“ lässt sich auswählen, der Versand schlägt aber fehl, bis er auf dem Server eingerichtet ist.',
          'Die Empfänger der Materialberichte sind beim Senden vorbelegt und dort änderbar. Ändern dürfen sie hier die Zugführung und die Gruppenführung Sanität. Empfänger der Schadensmeldung und der Führerscheinkontrollliste ändert nur die Zugführung; beim Einreichen einer Meldung lässt sich nur aus den hinterlegten auswählen.',
        ],
      },
      kilometer: {
        titel: 'Kilometer-Ampel',
        bloecke: [
          'Grün bleibt ein Fahrzeug, solange die restlichen Kilometer beim Mindesttempo in den verbleibenden vollen Monaten erreichbar sind; der laufende Monat zählt nicht mit. Die beiden Werte legen fest, ab wie vielen Monaten Rückstand die Ampel gelb und rot wird.',
        ],
      },
      organisation: {
        titel: 'Organisationsstammdaten',
        bloecke: [
          'Landes- und Regionalverband stehen im Ehrungsantrag, Ortsverein und Verantwortliche auf den Kalenderdrucken. Ändern darf sie nur die Zugführung.',
        ],
      },
      vorgaenge: {
        titel: 'Vorgänge und Postfach-Adressen',
        bloecke: [
          'Die **Einheit** ist auf jeder neuen Schadensmeldung vorbelegt. Ändern darf sie nur die Zugführung.',
          'Die Mailadressen aller Fahrzeuge lädst du als Kontakte herunter, als CSV für Outlook oder als vCard. Sie folgen Kennzeichen und Funkrufname (ohne „72“).',
        ],
      },
    },
    siehe: [
      'kilometeruebersicht/senden',
      'fahrzeugcheck/belege',
      'schadensmeldung/senden',
      'postfach/adressen',
    ],
  },
  dokumentvorlagen: {
    titel: 'Dokumentvorlagen',
    icon: 'description',
    bereich: 'Verwaltung',
    seite: '/verwaltung/dokumentvorlagen',
    einleitung:
      'Die Word- und PDF-Formulare, die die App ausfüllt. Fehlt eines, lässt sich das zugehörige Dokument nicht erstellen.',
    abschnitte: {
      ersetzen: {
        titel: 'Formular hinterlegen oder ersetzen',
        bloecke: [
          'Lade die leere Originaldatei hoch. Passen die Formularfelder nicht zur erwarteten Fassung, lehnt die App sie ab. Lade die bisherige Datei vor dem Ersetzen herunter, wenn du sie aufheben willst.',
          {
            punkte: [
              '**Führerscheinliste**: Name, ausstellende Behörde, Führerscheindatum und -nummer.',
              '**Teilnehmendenliste** und **Alarmierungsnachweis**: Titel, Freigabe und Revision des PDF kommen aus der hinterlegten Word-Datei, das Aussehen entspricht Revision 3.2.',
              '**Ehrungsantrag**: Revision 3.2.',
              '**Schadensmeldung**: Anlage 5, Stand 23.11.2023.',
            ],
          },
          'Felder für Prüfung und Verleihungsdatum bleiben in den Ausdrucken frei.',
        ],
      },
    },
    siehe: ['fuehrerscheine', 'teilnehmendenliste', 'offene-ehrungen', 'schadensmeldung'],
  },
  'einsatz-vorlagen': {
    titel: 'Einsatz-Vorlagen',
    icon: 'library_books',
    bereich: 'Verwaltung',
    seite: '/verwaltung/einsatz-vorlagen',
    einleitung:
      'Vorlagen für PEP und Aufbau. Ein Einsatz kopiert die Vorlage; spätere Änderungen an ihr wirken nicht auf bestehende Einsätze.',
    abschnitte: {
      anlegen: {
        titel: 'Vorlagen anlegen',
        bloecke: [
          'Am einfachsten planst du einen Einsatz und wählst dort **Als Vorlage speichern** (PEP) oder **Als neue Vorlage speichern…** (Aufbau). Hier legst du Vorlagen auch leer oder aus einer Datei an, benennst sie um und löschst sie.',
        ],
      },
    },
    siehe: ['pep', 'aufbau', 'packliste-import'],
  },
  'lager-artikel': {
    titel: 'Lager, Artikel und Kisten',
    icon: 'warehouse',
    bereich: 'Verwaltung',
    seite: '/verwaltung/einsatz-stammdaten',
    einleitung:
      'Einmal gepflegt, stehen Lager, Artikel und Kisten in jedem Aufbau bereit. Lager und Artikel speichern sofort, eine Kiste mit **Speichern**.',
    abschnitte: {
      lager: {
        titel: 'Lager und Plätze',
        bloecke: [
          'Die Reihenfolge der Lager ist der Laufweg: Die Zettel sortieren das Material genau so. Innerhalb eines Lagers ordnen die Plätze, etwa Regale, die Zeilen. Verschiebe Lager am Griff oder mit den Pfeilen.',
          'Lager und Plätze, die noch verwendet werden, lassen sich nicht löschen.',
        ],
      },
      artikel: {
        titel: 'Artikel',
        bloecke: [
          'Ein Artikel hat Namen, Einheit und Heimatlager. Der Filter **Ohne Heimatlager** zeigt Artikel, die auf den Zetteln sonst keinem Lager zugeordnet sind. Artikel in einer Kiste oder einem Aufbau lassen sich nicht löschen.',
        ],
      },
      kisten: {
        titel: 'Kisten',
        bloecke: [
          'Eine Kiste bündelt Artikel, die gemeinsam gepackt werden. Unter **Drucken** gibt es das **Kistenschild** zum Aufkleben und den **Kistenzettel** zum Packen und Kontrollieren. Gedruckt wird der gespeicherte Stand.',
        ],
      },
    },
    siehe: ['aufbau'],
  },
  'packliste-import': {
    titel: 'Packliste importieren',
    icon: 'upload_file',
    bereich: 'Verwaltung',
    seite: '/verwaltung/packliste-import',
    einleitung: 'Übernimmt eine Excel-Packliste als Aufbau-Vorlage.',
    abschnitte: {
      datei: {
        titel: 'Aufbau der Datei',
        bloecke: [
          'Gelesen werden die Spalten Anzahl, Material, Lagerort, Lagerplatz und „Transport mit“. Das Ziel in „Transport mit“ bestimmt die Ebene: ein Fahrzeug, ein Wagen (der Name enthält „wagen“) oder eine Kiste.',
          'Steht im Lagerort nach einem Komma eine Kiste, etwa „Kaltlager, Alu-Kiste“, liegt der Artikel in dieser Kiste.',
        ],
      },
      vorschau: {
        titel: 'Vorschau und Zuordnung',
        bloecke: [
          {
            schritte: [
              'Prüfe die Hinweise unter **Zu prüfen**. Unklare Zeilen werden gemeldet, nicht verworfen.',
              'Ordne Lagerorte einem bestehenden Lager zu oder lass sie neu anlegen.',
              'Ordne Artikel dem Katalog zu; ähnliche Namen sind vorbelegt. Ohne Zuordnung wird daraus ein freier Artikel.',
              'Benenne die Vorlage und wähle **Als Aufbau-Vorlage anlegen**.',
            ],
          },
          'Fehlende Lager und Plätze werden dabei in den Stammdaten angelegt.',
        ],
      },
    },
    siehe: ['aufbau', 'lager-artikel'],
  },
  'fahrzeug-import': {
    titel: 'Fahrzeuge importieren',
    icon: 'upload_file',
    bereich: 'Verwaltung',
    seite: '/verwaltung/fahrzeuge-import',
    einleitung: 'Legt viele Fahrzeuge auf einmal aus einer CSV-Datei an.',
    abschnitte: {
      datei: {
        titel: 'Aufbau der Datei',
        bloecke: [
          'Am einfachsten beginnst du mit der Mustervorlage. Die Kopfzeile ist Pflicht.',
          {
            punkte: [
              'Pflicht: `bezeichnung`, `kennzeichen`',
              'Optional: `funkrufname`, `fahrgestellnummer`, `eigentuemer`, `bemerkung`, `hu_faellig`, `hu_erinnerung_tage`',
            ],
          },
          'Ohne Eigentümer gilt „Organisation“ und damit kein Jahressoll. Weitere Wartungstermine pflegst du danach in der Fahrzeugakte.',
        ],
      },
      ablauf: {
        titel: 'Vorschau und Import',
        bloecke: [
          'Die Vorschau zeigt je Zeile, ob sie angelegt wird. Ein bereits vergebenes Kennzeichen wird abgewiesen, bestehende Fahrzeuge werden nie überschrieben. Den Bericht kannst du als CSV herunterladen.',
        ],
      },
    },
    siehe: ['fahrzeuge'],
  },
  'kalender-import': {
    titel: 'Kalender aus Excel übernehmen',
    icon: 'event_note',
    bereich: 'Verwaltung',
    seite: '/verwaltung/kalender-migration',
    einleitung:
      'Übernimmt die frühere Excel-Arbeitsmappe einmalig in den Kalender. Das geht nur, solange der Kalender leer ist.',
    abschnitte: {
      ablauf: {
        titel: 'Übernehmen',
        bloecke: [
          'Wähle die Datei, prüfe die Vorschau und die Lesehinweise und starte die Übernahme. Übernommen werden alle Jahresblätter, die offenen Ideen und die KatS-Themen, entweder vollständig oder gar nicht. Danach wird nur noch im Kalender gearbeitet.',
        ],
      },
    },
    siehe: ['kalender'],
  },
} satisfies Record<string, HilfeKapitel>;
