import type { HilfeKapitel } from '../hilfe.model';

export const FAHRZEUGE = {
  fahrzeuge: {
    titel: 'Fahrzeuge im Überblick',
    icon: 'local_shipping',
    bereich: 'Fahrzeuge',
    seite: '/fahrzeuge',
    einleitung:
      'Die Übersicht zeigt je Fahrzeug den Stand der Mindestkilometer und den nächsten Wartungstermin als Ampel.',
    abschnitte: {
      uebersicht: {
        titel: 'Übersicht und Liste',
        bloecke: [
          'Wähle ein Fahrzeug, um Kilometer und nächste Termine zu sehen; **Akte öffnen** führt zum Bearbeiten. Die Liste zeigt alle Fahrzeuge mit Suche und Eigentümerfilter. Kommst du über eine Schnellaktion der Startseite, führt ein Tipp auf das Fahrzeug direkt zum Kilometerstand oder zur Schadensmeldung.',
        ],
      },
      ampel: {
        titel: 'Mindestkilometer und Ampel',
        bloecke: [
          'Das Jahressoll hängt vom Eigentümer ab: Land NRW 150 km, Bund 50 km je Monat, Organisation keine Vorgabe.',
          'Grün heißt: Die restlichen Kilometer sind bis Jahresende beim Mindesttempo erreichbar. Gelb und Rot zeigen den Rückstand; ab wie vielen Monaten, steht in der Systemkonfiguration.',
          'Bei **Datenlage unvollständig** fehlt der Stand vom Jahresanfang. Trage ihn in der Fahrzeugakte mit **Jahresanfang nachtragen** ein.',
        ],
      },
      anlegen: {
        titel: 'Fahrzeug anlegen',
        bloecke: [
          '**Neues Fahrzeug** öffnet eine leere Akte. Jedes Kennzeichen darf nur einmal vorkommen. Die **Gruppe** bestimmt, welche Gruppenführung Meldungen freigibt und Mails sieht. Viele Fahrzeuge auf einmal legst du über den CSV-Import an.',
        ],
      },
    },
    siehe: [
      'fahrzeugakte',
      'kilometer-erfassen',
      'kilometeruebersicht',
      'fahrzeug-import',
      'systemkonfiguration/kilometer',
    ],
  },
  kilometeruebersicht: {
    titel: 'Kilometerübersicht und Bericht',
    icon: 'speed',
    bereich: 'Fahrzeuge',
    seite: '/fahrzeuge/kilometer',
    einleitung:
      'Zeigt alle Fahrzeuge mit letztem Stand, Ablesedatum, Jahresbilanz und Ampel und verschickt diese Aufstellung als Bericht per Mail.',
    abschnitte: {
      lesen: {
        titel: 'Aufstellung lesen',
        bloecke: [
          'Zunächst stehen nur Fahrzeuge mit vorgeschriebener Laufleistung in der Tabelle. **Alle Fahrzeuge anzeigen** ergänzt die übrigen.',
          '**Startstand unvollständig** oder **nicht berechenbar** heißt, dass eine Ablesung fehlt, meist die vom Jahresanfang. Trage sie in der Fahrzeugakte nach.',
        ],
      },
      senden: {
        titel: 'Bericht senden',
        bloecke: [
          '**Bericht senden** zeigt vorher die Empfängeradresse und fragt nach. Verschickt wird immer der gesamte Fuhrpark, auch wenn die Tabelle gefiltert ist. Einen automatischen Versand gibt es nicht.',
          'Ist der Knopf gesperrt, fehlt die Empfängeradresse oder der Versandweg ist nicht eingerichtet. Beides steht in der Systemkonfiguration unter **E-Mail**.',
        ],
      },
    },
    siehe: ['fahrzeugakte/kilometer', 'systemkonfiguration/email', 'systemkonfiguration/kilometer'],
  },
  fahrzeugakte: {
    titel: 'Fahrzeugakte',
    icon: 'folder_open',
    bereich: 'Fahrzeuge',
    einleitung:
      'Alles zu einem Fahrzeug in Reitern. Stammdaten und Wartung sicherst du mit **Speichern**, Kilometerstände werden einzeln gespeichert.',
    abschnitte: {
      stammdaten: {
        titel: 'Stammdaten',
        bloecke: [
          'Der **Eigentümer** legt das Jahressoll fest, die **Gruppe** die Zuständigkeit für Freigaben. Aus Kennzeichen und Funkrufname entstehen die Mailadressen des Fahrzeugs; ändert sich eins davon, ändert sich auch die Adresse.',
        ],
      },
      wartung: {
        titel: 'Wartung',
        bloecke: [
          'Lege die Hauptuntersuchung oder einen weiteren Termin mit Fälligkeit und **Vorlauf** in Tagen an. Innerhalb des Vorlaufs wird die Ampel gelb, nach der Fälligkeit rot.',
          'Ist ein Termin erledigt, trage das Datum ein und lege den nächsten an. Es kann immer nur eine offene Hauptuntersuchung geben.',
        ],
      },
      kilometer: {
        titel: 'Kilometer',
        bloecke: [
          'Der Reiter zeigt die Jahresbilanz und alle Ablesungen.',
          {
            punkte: [
              '**Korrigieren** ergänzt einen berichtigten Stand, die ursprüngliche Ablesung bleibt sichtbar.',
              'Löschen geht erst, wenn keine Korrektur mehr auf die Ablesung verweist. Lösche dann zuerst die Korrektur.',
              '**Jahresanfang nachtragen** schließt die Lücke, wenn der Stand vom Jahresbeginn fehlt.',
            ],
          },
        ],
      },
      formulare: {
        titel: 'Formulare',
        bloecke: [
          '**Neue Meldung ausfüllen** startet eine Schadens- und Verlustmeldung und legt zugleich den Vorgang dazu an. Darunter stehen die bisherigen Meldungen des Fahrzeugs.',
        ],
      },
      vorgaenge: {
        titel: 'Vorgänge',
        bloecke: [
          'Alle Vorgänge „Fahrzeug/Material defekt“ mit ihrer Stufe. Angebote nimmt die App auch per Mail an: Jedes Fahrzeug hat eine Adresse aus dem Kennzeichen und eine aus dem Funkrufname. Die Mails erscheinen im Postfach.',
        ],
      },
      'qr-codes': {
        titel: 'QR-Codes',
        bloecke: [
          {
            punkte: [
              '**Übersicht** öffnet die Fahrzeugakte.',
              '**Erfassen – mit Anmeldung**: Die Ablesung gilt sofort.',
              '**Melden – ohne Anmeldung**: Jede Person mit dem Code kann melden; die Meldung zählt erst nach der Freigabe.',
            ],
          },
          'Der **Druckbogen** enthält alle Codes des Fahrzeugs; einzeln gibt es sie als SVG.',
          {
            hinweis:
              'Ist ein Aufkleber in falsche Hände geraten, wähle **Code erneuern**. Alle bisher gedruckten Aufkleber ohne Anmeldung werden damit ungültig und müssen ersetzt werden.',
          },
        ],
      },
      verlauf: {
        titel: 'Verlauf',
        bloecke: [
          'Protokolliert, wer wann Stammdaten, Wartung oder Kilometer geändert hat. Einträge lassen sich nicht bearbeiten.',
        ],
      },
    },
    siehe: ['kilometer-erfassen', 'schadensmeldung', 'vorgang', 'verwaltung/qr-boegen'],
  },
  'kilometer-erfassen': {
    titel: 'Kilometer erfassen',
    icon: 'speed',
    bereich: 'Fahrzeuge',
    einleitung:
      'Am schnellsten geht es mit dem QR-Code im Fahrzeug oder über **Kilometer** auf der Startseite.',
    abschnitte: {
      angemeldet: {
        titel: 'Angemeldet erfassen',
        bloecke: [
          'Trage Stand und Datum ein und speichere; die Ablesung gilt sofort. Die App warnt, wenn der Stand unter dem letzten liegt oder stark abweicht. Speichern geht trotzdem; vermerke etwa einen Tachotausch in der Bemerkung.',
        ],
      },
      oeffentlich: {
        titel: 'Ohne Anmeldung melden',
        bloecke: [
          'Über den Code **Melden – ohne Anmeldung** genügen Name und Kilometerstand. Den letzten Stand zeigt die Seite bewusst nicht. Die Meldung wird erst nach der Freigabe durch Zug- oder Gruppenführung zum Kilometerstand.',
        ],
      },
    },
    siehe: ['freigabe-kilometer', 'fahrzeugakte/kilometer', 'verwaltung/qr-boegen'],
  },
  schadensmeldung: {
    titel: 'Schadens- und Verlustmeldung',
    icon: 'report_problem',
    bereich: 'Fahrzeuge',
    einleitung:
      'Die Meldung (Anlage 5) gehört immer zu einem Vorgang eines Fahrzeugs. Die Reihenfolge ist: ausfüllen, unterschreiben, einreichen.',
    abschnitte: {
      ausfuellen: {
        titel: 'Ausfüllen',
        bloecke: [
          'Pflichtangaben sind mit * markiert; oben siehst du, wie viele noch fehlen. Passt der Sachverhalt nicht in das Feld des Formulars, hängt der Druck ein Beiblatt an.',
        ],
      },
      unterschriften: {
        titel: 'Unterschriften',
        bloecke: [
          'Speichere zuerst die Angaben. Zwei Unterschriften sind Pflicht, eine ist optional; die Reihenfolge ist egal.',
          {
            punkte: [
              '**Selbst unterschreiben** setzt deine hinterlegte Unterschrift.',
              '**Zur Unterschrift weitergeben** erstellt der gewählten Person eine Aufgabe. Mit **Zurückziehen** nimmst du sie zurück.',
            ],
          },
          'Danach ist der Text gesperrt. Zum Ändern wähle **Unterschriften entfernen und bearbeiten**; es muss dann neu unterschrieben werden.',
        ],
      },
      senden: {
        titel: 'Drucken und einreichen',
        bloecke: [
          'Beides geht nach den zwei Pflichtunterschriften. **Einreichen per E-Mail** sendet das PDF an die hinterlegten Empfänger und setzt den Vorgang auf „Eingereicht“; dafür muss mindestens ein Angebot vorliegen. Vorher lässt sich die Meldung mit **Per E-Mail senden** verschicken, ohne sie einzureichen.',
          'Angebote gehen nur mit, wenn sie zusammen höchstens 3 MB groß sind. Nach dem Einreichen ist die Meldung nicht mehr änderbar.',
        ],
      },
    },
    siehe: ['erste-schritte/konto', 'vorgang', 'systemkonfiguration/vorgaenge'],
  },
  vorgang: {
    titel: 'Vorgang „Fahrzeug/Material defekt“',
    icon: 'build',
    bereich: 'Fahrzeuge',
    einleitung:
      'Ein Vorgang begleitet einen Schaden von der Meldung bis zur Reparatur. Die Seite nennt immer den nächsten Schritt und was dafür fehlt.',
    abschnitte: {
      stufen: {
        titel: 'Die sechs Stufen',
        bloecke: [
          {
            schritte: [
              '**Schadensmeldung ausgefüllt**: alle Pflichtangaben sind da.',
              '**Angebote eingeholt**: mindestens ein Angebot liegt am Vorgang.',
              '**Eingereicht**: mit beiden Pflichtunterschriften per E-Mail gesendet.',
              '**Genehmigt**: setzt nur die Zugführung.',
              '**Geplant**: der Termin steht.',
              '**Erledigt**: der Vorgang ist abgeschlossen.',
            ],
          },
          '**Eine Stufe zurück** geht jederzeit vor dem Einreichen, danach nur durch die Zugführung. Der **Verlauf** hält jeden Schritt fest.',
        ],
      },
      angebote: {
        titel: 'Angebote',
        bloecke: [
          'Lade Angebote als PDF, PNG oder JPEG hoch (bis 10 MB je Datei, höchstens 10 je Vorgang) oder wähle **Aus Postfach übernehmen**. Nach dem Einreichen lassen sie sich nicht mehr ändern.',
        ],
      },
    },
    siehe: ['schadensmeldung', 'postfach'],
  },
  postfach: {
    titel: 'Postfach',
    icon: 'inbox',
    bereich: 'Fahrzeuge',
    seite: '/vorgaenge/postfach',
    einleitung:
      'Hier kommen Angebote an, die Werkstätten per Mail schicken. Von hier ordnest du sie einem Vorgang zu.',
    abschnitte: {
      zuordnen: {
        titel: 'Mail zuordnen',
        bloecke: [
          {
            schritte: [
              'Öffne die Mail und kreuze die Anhänge an, die zum Angebot gehören.',
              'Wähle den Vorgang. Er muss vor der Stufe „Eingereicht“ stehen.',
              'Wähle **Angekreuzte Anhänge als Angebot übernehmen**.',
            ],
          },
          'Die Mail wird danach gelöscht; Betreff, Absender und Textanfang bleiben als Notiz am Angebot. Mails ohne brauchbaren Anhang kannst du nur verwerfen.',
        ],
      },
      adressen: {
        titel: 'Adressen und Sichtbarkeit',
        bloecke: [
          'Nenne der Werkstatt am besten die Adresse des Fahrzeugs aus der Fahrzeugakte, Reiter **Vorgänge**. Solche Mails sehen die zuständige Gruppenführung und die Zugführung. Mails an die Sammeladresse oder eine unbekannte Adresse sieht nur die Zugführung.',
          { hinweis: 'Offene Mails werden nach 30 Tagen automatisch gelöscht.' },
        ],
      },
    },
    siehe: ['vorgang/angebote', 'systemkonfiguration/vorgaenge'],
  },
} satisfies Record<string, HilfeKapitel>;
