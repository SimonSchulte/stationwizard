import type { HilfeKapitel } from '../hilfe.model';

export const PERSONAL = {
  personal: {
    titel: 'Personalübersicht',
    icon: 'badge',
    bereich: 'Personal',
    seite: '/personal',
    einleitung:
      'Zeigt das aktive Personal aus dem HiOrg-Server mit Gruppen, Qualifikationen und Handynummer. Geändert wird es ausschließlich in HiOrg.',
    abschnitte: {
      nutzen: {
        titel: 'Suchen und filtern',
        bloecke: [
          'Suche nach Namen oder grenze auf Gruppen ein. Nach Änderungen in HiOrg hilft **Aktualisieren** unter **Weitere Aktionen**. Dort geht es auch zu den Listen und Ehrungen.',
        ],
      },
    },
    siehe: ['hiorg/verbinden', 'fuehrerscheine', 'teilnehmendenliste', 'ehrungen'],
  },
  fuehrerscheine: {
    titel: 'Führerscheinkontrolle',
    icon: 'drive_eta',
    bereich: 'Personal',
    seite: '/personal/fuehrerscheine',
    einleitung:
      'Scanne die Karten nacheinander; die App merkt sich je Person, wann zuletzt geprüft wurde. Das Word-Dokument lässt sich danach ausfüllen, unterschrieben wird weiter auf Papier.',
    abschnitte: {
      liste: {
        titel: 'Liste vorbereiten',
        bloecke: [
          {
            schritte: [
              'Filtere auf die Gruppen, die kontrolliert werden.',
              'Ergänze fehlende ausstellende Behörden; HiOrg liefert sie nicht. Der Filter **Ohne Behörde** zeigt die Lücken.',
              'Wähle **Word-Dokument herunterladen**. Es enthält die angezeigten Personen, für die eine Führerscheinnummer erfasst ist.',
            ],
          },
          'Das Symbol neben der Nummer zeigt, ob die Prüfziffer stimmt. Ist sie falsch, vergleiche die Nummer mit der Karte und berichtige sie in HiOrg.',
        ],
      },
      kamera: {
        titel: 'Führerscheine scannen',
        bloecke: [
          {
            schritte: [
              'Wähle **Führerscheine scannen** und erlaube den Kamerazugriff.',
              'Halte Feld 5 (Nummer) groß und scharf in den Rahmen; die Felder 4a und 4c darüber sollten mit im Bild sein.',
              'Vergleiche die angezeigte Person mit der Karte und beachte den Hinweis zur Übereinstimmung.',
              'Die App vergleicht danach das Ausstellungsdatum (Feld 4a) mit HiOrg. Weicht es ab oder ist es nicht lesbar, vergleiche es selbst und berichtige einen falschen Wert in HiOrg.',
              'Fehlte die Behörde, prüfe den gelesenen Vorschlag und wähle **Übernehmen und weiter**. Ohne diesen Schritt wird die Behörde nicht gespeichert.',
              'Wähle **Nächste Karte**.',
            ],
          },
          'Bei sicher erkannter Nummer wird die Prüfung ohne weiteren Tipp erfasst, auch wenn das Ausstellungsdatum nicht lesbar war. Bei unsicherer Nummer oder abweichendem Datum entscheidest du: **Als geprüft erfassen**. **Rückgängig** geht am selben Tag und stellt die vorherige Prüfung wieder her.',
          'Tipp für viele Karten: Du musst den Datumsvergleich nicht abwarten. Mit **Nächste Karte** wird die Prüfung bei sicher erkannter Nummer trotzdem erfasst, dann aber ohne Datumsvergleich.',
          'Wird nichts gefunden, vermeide Spiegelungen und gehe näher heran. Fehlt die Nummer in HiOrg oder ist sie dort falsch, kann die Person nicht gefunden werden. Kamerabilder verlassen dein Gerät nicht.',
        ],
      },
      pruefungen: {
        titel: 'Geprüfte Führerscheine ansehen und senden',
        bloecke: [
          {
            punkte: [
              '**Zuletzt erfasst**: letzte Prüfung in dieser App, mit Person. Das Symbol daneben erfasst eine Prüfung ohne Kamera.',
              '**Letzte Dokumentation (HiOrg-Server)**: letzte „Führerscheinüberprüfung“ in HiOrg. „–“ heißt, dass dort keine steht. Die App liest nur; in HiOrg trägst du die Prüfung selbst ein.',
            ],
          },
          '**Erfasst** und **Nicht erfasst** filtern ab dem Tag unter **Erfasst seit**, auch für das Word-Dokument.',
          '**Liste senden** schickt alle seit diesem Tag Geprüften mit Name, Zeitpunkt und prüfender Person an den Empfänger aus der Systemkonfiguration. Suche und Gruppen wirken sich darauf nicht aus. Führerscheinnummern stehen nicht in der E-Mail.',
        ],
      },
    },
    siehe: ['dokumentvorlagen', 'systemkonfiguration', 'hiorg/verbinden'],
  },
  teilnehmendenliste: {
    titel: 'Teilnehmendenliste',
    icon: 'assignment_ind',
    bereich: 'Personal',
    seite: '/personal/teilnehmendenliste',
    einleitung:
      'Erzeugt die Teilnehmendenliste oder den Alarmierungsnachweis (mit Zeitspalte) aus dem HiOrg-Personal.',
    abschnitte: {
      erstellen: {
        titel: 'Liste erstellen',
        bloecke: [
          {
            schritte: [
              'Wähle die Art der Liste und die Gruppen. „OV Bielefeld“ ist vorausgewählt, jede weitere Gruppe erweitert die Liste.',
              'Fülle den Kopf bei Bedarf aus; leere Felder bleiben zum Eintragen von Hand frei.',
              'Nimm einzelne Personen über den Haken heraus.',
              'Wähle **Exportieren**. Das PDF entsteht immer, die Word-Datei nur mit **Zusätzlich als Word-Datei**.',
            ],
          },
          'Am Ende folgt immer eine leere Seite für weitere Personen. Auswahl und Kopfangaben werden nicht gespeichert.',
        ],
      },
    },
    siehe: ['dokumentvorlagen'],
  },
  ehrungen: {
    titel: 'Ehrungsmanager',
    icon: 'military_tech',
    bereich: 'Personal',
    seite: '/personal/ehrungen',
    einleitung:
      'Führt Dienststunden, Eintrittsdatum und erhaltene Auszeichnungen je Person und berechnet daraus, was zu vergeben ist.',
    abschnitte: {
      stunden: {
        titel: 'Stunden pflegen',
        bloecke: [
          '**Stunden importieren** nimmt eine Liste mit einer Person je Zeile, etwa `Nachname, Vorname 6.546,98`. Bekannte Personen werden aktualisiert, neue angelegt, fehlende bleiben unverändert.',
          'Im Feld **Nachtrag** ergänzt du Stunden von Hand, immer mit dem Jahr des Stands. Gerechnet wird mit der größeren der beiden Zahlen. Das Protokoll der Person zeigt jede Änderung der Stunden.',
        ],
      },
      erhalten: {
        titel: 'Erhaltene Auszeichnungen und Eintritt',
        bloecke: [
          'Hake an, was die Person bereits hat, und trage das Jahr der Vergabe ein. Der Status **Jahr fehlt** zeigt Lücken. Das Eintrittsdatum gibst du ein oder holst es für alle mit **Eintritt aus HiOrg übernehmen**.',
          'Haken, Datum und Nachträge werden gesammelt und erst mit **Speichern** übernommen.',
        ],
      },
      regeln: {
        titel: 'So wird „Zu vergeben“ berechnet',
        bloecke: [
          {
            punkte: [
              '**Leistungsabzeichen** nach Stunden: Bronze über 1000, Silber über 2000, Gold über 4000.',
              '**Jubiläumszeichen** nach Mitgliedsjahren (laufendes Jahr minus Eintrittsjahr): 25, 40, 50 und 60 Jahre.',
              '**Jubiläumsuhr** nach 30, 40 und 50 Jahren. Unterbrechungen der Tätigkeit kennt die App nicht; prüfe sie selbst.',
              '**Ehrenzeichen** nur bei angehakten „Besonderen Verdiensten“: Ehrenzeichen ab 4, am Bande ab 6 Dienstjahren, Ehrennadel 12 Jahre nach dem Ehrenzeichen am Bande. Dafür muss dessen Vergabejahr eingetragen sein.',
            ],
          },
          'Leistungsabzeichen und Ehrenzeichen werden der Reihe nach vergeben. Fehlt eine Vorstufe, nennt „Zu vergeben“ diese zuerst und warnt, dass der Anspruch weiter reicht. Hervorgehoben ist, was noch nicht als erhalten angehakt ist.',
        ],
      },
      export: {
        titel: 'Filtern und exportieren',
        bloecke: [
          'Filtere nach Auszeichnung und nach **Erhalten**, **Fällig** oder **Jahr fehlt**. **Excel herunterladen** enthält auch ein Blatt mit allen Warnungen.',
        ],
      },
    },
    siehe: ['offene-ehrungen'],
  },
  'offene-ehrungen': {
    titel: 'Offene Ehrungen',
    icon: 'pending_actions',
    bereich: 'Personal',
    seite: '/personal/offene-ehrungen',
    einleitung:
      'Arbeitsliste der anstehenden Auszeichnungen: je Person und Gruppe die nächste vergebbare Stufe aus dem gespeicherten Stand des Ehrungsmanagers.',
    abschnitte: {
      ablauf: {
        titel: 'Vom Vorschlag zum Antrag',
        bloecke: [
          {
            schritte: [
              'Wähle den zuständigen OV und hake **Abgestimmt OB** an, sobald die Ehrung mit dem Ortsbeauftragten abgestimmt ist.',
              'Schreibe die Begründung; sie kommt in den Antrag.',
              'Wähle **Antrag** und gib die Tätigkeit an. Das Formular wird vorausgefüllt heruntergeladen und zählt danach als beantragt.',
              'Prüfe das PDF. Felder ohne Daten bleiben leer, die Seite nennt den Grund. Verleihungsdatum und Unterschriften trägst du von Hand ein.',
              'Hake die Auszeichnung nach der Verleihung im Ehrungsmanager als erhalten an. Sie verschwindet dann aus dieser Liste.',
            ],
          },
          'Anschrift und Geburtsdatum holt die App erst beim Erstellen aus HiOrg; dafür muss dein HiOrg-Konto verbunden sein.',
        ],
      },
      export: {
        titel: 'Excel-Liste',
        bloecke: ['**Excel** gibt die gerade angezeigten Einträge samt Bearbeitungsstand aus.'],
      },
    },
    siehe: ['ehrungen/regeln', 'systemkonfiguration/organisation', 'dokumentvorlagen'],
  },
} satisfies Record<string, HilfeKapitel>;
