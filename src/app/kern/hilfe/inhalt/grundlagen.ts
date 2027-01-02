import type { HilfeKapitel } from '../hilfe.model';

export const GRUNDLAGEN = {
  'erste-schritte': {
    titel: 'Erste Schritte',
    icon: 'home',
    bereich: 'Grundlagen',
    seite: '/',
    einleitung:
      'HiorgWache bündelt Kalender, Einsatzplanung, Personal, Fahrzeuge, Material und Angebote der Einheit. Du meldest dich mit deinem freigeschalteten Google-Konto an; ein eigenes Passwort gibt es nicht.',
    abschnitte: {
      startseite: {
        titel: 'Startseite',
        bloecke: [
          {
            punkte: [
              '**Schnellaktionen** führen direkt zum Erfassen: Kilometer, Fahrzeugcheck, Schaden, Führerschein(e) prüfen.',
              '**Wartet auf dich** zeigt offene Aufgaben und Mails im Postfach mit ihrer Anzahl.',
              '**Nächste Dienste** kommt aus dem HiOrg-Kalender.',
              '**Bereiche** öffnet die einzelnen Module.',
            ],
          },
        ],
      },
      navigation: {
        titel: 'Navigation',
        bloecke: [
          'Das Menü öffnet sich über das Symbol oben links. Der Name eines Bereichs öffnet dessen Seite, der Pfeil daneben klappt die Unterseiten auf. Die Zahl am Menüsymbol zählt offene Aufgaben und Postfach zusammen.',
          'Am Handy stehen Filter hinter **Filter** und weitere Aktionen hinter den drei Punkten.',
        ],
      },
      konto: {
        titel: 'Anzeigename und Unterschrift',
        bloecke: [
          'Ein Klick auf dein Bild oben rechts öffnet das Kontomenü.',
          {
            punkte: [
              '**Anzeigename** ersetzt den Namen aus der Anmeldung. Er erscheint in Listen und Protokollen sowie in neuen Unterschriften und Versandtexten. Ein leeres Feld stellt den Namen aus der Anmeldung wieder her.',
              '**Unterschrift** hinterlegst du einmal, als Schrift oder gezeichnet. Sie wird gesetzt, wenn du ein Dokument selbst unterschreibst. Bereits unterschriebene Dokumente ändern sich dadurch nicht.',
              '**Abmelden** beendet die Sitzung.',
            ],
          },
        ],
      },
      hilfe: {
        titel: 'Hilfe benutzen',
        bloecke: [
          'Das Fragezeichen neben dem Seitentitel öffnet das passende Kapitel direkt über der Seite; deine Eingaben bleiben dabei erhalten. Die vollständige Anleitung mit Suche steht im Menü unter **Anleitung**.',
        ],
      },
    },
    siehe: ['speichern', 'rollen'],
  },
  speichern: {
    titel: 'Speichern und Konflikte',
    icon: 'save',
    bereich: 'Grundlagen',
    einleitung:
      'Die meisten Seiten speichern erst mit **Speichern**. Solange etwas offen ist, steht dort „Nicht gespeichert“ oder ein Punkt, und die App fragt nach, bevor du die Seite verlässt.',
    abschnitte: {
      sofort: {
        titel: 'Was sofort gespeichert wird',
        bloecke: [
          {
            punkte: [
              'Lager, Artikel und Preiskatalog: jede Änderung.',
              'Offene Ehrungen: Haken und zuständiger OV beim Klick, die Begründung beim Verlassen des Feldes.',
              'Geprüfte Führerscheine: beim Erkennen der Karte oder beim Klick.',
              'Ausstellende Behörde auf der Führerscheinliste: beim Verlassen des Feldes.',
              'Stufenwechsel, Unterschriften und Angebote eines Vorgangs.',
            ],
          },
        ],
      },
      konflikt: {
        titel: 'Jemand anderes hat zwischenzeitlich gespeichert',
        bloecke: [
          'Die App überschreibt fremde Änderungen nie. Sie meldet den Konflikt, und deine Eingaben bleiben auf der Seite stehen.',
          {
            schritte: [
              'Sichere deinen Stand, falls die Seite das anbietet: Excel-Kopie im Kalender, JSON in der PEP.',
              'Lade den aktuellen Stand.',
              'Trage deine Änderungen dort nach und speichere erneut.',
            ],
          },
        ],
      },
      sitzung: {
        titel: 'Sitzung abgelaufen oder keine Verbindung',
        bloecke: [
          'Sichere ungespeicherte Änderungen als Datei, bevor du dich neu anmeldest; beim Neuladen gehen sie verloren.',
          'Ist nach einer Störung unklar, ob gespeichert wurde, prüfe zuerst den gespeicherten Stand und speichere erst dann noch einmal.',
        ],
      },
    },
  },
  hiorg: {
    titel: 'HiOrg-Server',
    icon: 'cloud_sync',
    bereich: 'Grundlagen',
    einleitung:
      'Die App liest Termine und Personal aus dem HiOrg-Server, ändert dort aber nichts. Fällt HiOrg aus, bleiben die gespeicherten Daten der App nutzbar.',
    abschnitte: {
      verbinden: {
        titel: 'Eigenes HiOrg-Konto verbinden',
        bloecke: [
          'Für Personaldaten verbindest du dich einmalig mit deinem eigenen HiOrg-Konto. Du siehst danach genau das Personal, das dein Konto sehen darf.',
          {
            schritte: [
              'Öffne **Personal** und wähle **HiOrg-Anmeldung in neuem Tab öffnen**. Steht dort stattdessen **Mit HiOrg-Server verbinden**, läuft die Verbindung nach der Anmeldung von selbst.',
              'Melde dich im neuen Tab bei HiOrg an. Danach erscheint eine Fehlerseite von Cloudflare Access; das ist erwartet.',
              'Kopiere die komplette Adresse aus der Adresszeile dieses Tabs und füge sie in der App ein.',
              'Wähle zügig **Verbindung abschließen**; der Code ist nur kurz gültig.',
            ],
          },
          'Trennen kannst du die Verbindung in der Personalübersicht unter **Weitere Aktionen**.',
        ],
      },
      quellen: {
        titel: 'Welche Daten woher kommen',
        bloecke: [
          {
            punkte: [
              '**HiOrg-Kalender**: Dienste und Veranstaltungen für Startseite, Kalender und Einsatzplanung. Dafür ist keine eigene Anmeldung nötig.',
              '**HiOrg-Personal**: Namen, Gruppen, Qualifikationen, Telefon und Fahrerlaubnis über dein verbundenes Konto. Es wird angezeigt, aber nicht in der App gespeichert, außer du übernimmst Personen in eine PEP.',
              '**EFS**: zusätzliche Quelle für das eingeteilte Personal eines Einsatzes.',
            ],
          },
        ],
      },
    },
  },
  rollen: {
    titel: 'Rollen und Rechte',
    icon: 'admin_panel_settings',
    bereich: 'Grundlagen',
    einleitung:
      'Die meisten Funktionen stehen allen angemeldeten Personen offen. Einige sind an eine Rolle gebunden, die in der Benutzerverwaltung vergeben wird.',
    abschnitte: {
      uebersicht: {
        titel: 'Was eine Rolle braucht',
        bloecke: [
          {
            punkte: [
              '**Zugführung**: Meldungen aller Gruppen freigeben, Vorgänge auf „Genehmigt“ setzen, das Sammelpostfach sehen, Organisationsdaten und Empfänger der Schadensmeldung ändern.',
              '**Gruppenführung**: Kilometermeldungen und Fahrzeugchecks der Fahrzeuge der eigenen Gruppe freigeben und deren Postfach-Mails sehen. Für die Gruppenführung Verpflegung gibt es keine Fahrzeuge.',
              '**Gruppenführung Sanität** zusätzlich: Empfänger der Materialberichte ändern.',
            ],
          },
        ],
      },
    },
    siehe: ['benutzer', 'aufgaben'],
  },
} satisfies Record<string, HilfeKapitel>;
