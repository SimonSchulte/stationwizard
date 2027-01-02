import type { HilfeKapitel } from '../hilfe.model';

export const EINSATZPLANUNG = {
  einsaetze: {
    titel: 'Einsätze',
    icon: 'event_note',
    bereich: 'Einsatzplanung',
    seite: '/einsatzplanung',
    einleitung:
      'Die Übersicht zeigt Dienste und Veranstaltungen aus dem HiOrg-Kalender und selbst angelegte Einsätze. Zu jedem Einsatz gehören höchstens eine PEP (wer steht wo) und ein Aufbau (was wird gepackt).',
    abschnitte: {
      finden: {
        titel: 'Einsatz finden oder anlegen',
        bloecke: [
          'Wechsle zwischen **Anstehend** und **Vergangen**, trenne Dienste von Veranstaltungen oder filtere auf Einsätze, denen PEP, Aufbau, HiOrg- oder EFS-Bezug fehlt. Was HiOrg nicht kennt, legst du mit **Einsatz anlegen** selbst an.',
          'Die Felder **PEP** und **Aufbau** auf der Karte öffnen das Vorhandene oder legen es an, leer oder als Kopie einer Vorlage. Eine Kopie bleibt unabhängig von ihrer Vorlage.',
        ],
      },
      efs: {
        titel: 'Personal aus EFS',
        bloecke: [
          'Die App sucht zu jedem HiOrg-Einsatz den passenden in EFS, über Titel und Datum. Bei einem eindeutigen Treffer kommt das dort eingeteilte Personal beim Anlegen der PEP mit.',
          'Bei **bitte prüfen** wählst du über **Treffer prüfen** den richtigen Einsatz. Mit **Keiner davon** bleibt der Einsatz ohne EFS; Personal holst du dann aus dem HiOrg-Server oder einer Liste.',
        ],
      },
      datei: {
        titel: 'Gespeicherte Plandatei öffnen',
        bloecke: [
          '**Datei öffnen** im Menü lädt eine als JSON gesicherte Planung. Beim ersten **Speichern** wählst du den Einsatz, zu dem sie gehört; Titel und Zeitraum kommen dann vom Einsatz.',
        ],
      },
    },
    siehe: ['pep', 'aufbau', 'einsatz-vorlagen'],
  },
  pep: {
    titel: 'PEP: Posten besetzen',
    icon: 'groups',
    bereich: 'Einsatzplanung',
    einleitung:
      'Links stehen die Posten, in der Mitte der gewählte Posten mit seinen Positionen, rechts der Helferpool. Das Band darüber zeigt, wie viele Positionen besetzt sind und was fehlt. Auf schmalen Bildschirmen wechselst du zwischen **Posten** und **Helferpool**.',
    abschnitte: {
      posten: {
        titel: 'Posten und Positionen',
        bloecke: [
          {
            schritte: [
              'Lege mit **Neuer Posten** einen Posten an und gib ihm Namen und Fahrzeug.',
              'Füge Positionen hinzu und lege je Position die taktische und medizinische Anforderung fest.',
              'Kennzeichne bei Bedarf die Position, die den Posten führt.',
            ],
          },
          '**Posten leeren** hebt alle Zuteilungen auf, die Positionen bleiben.',
        ],
      },
      helferpool: {
        titel: 'Helferpool füllen',
        bloecke: [
          {
            punkte: [
              '**Personal aus HiOrg-Server übernehmen**: Personen suchen und auswählen.',
              '**Personal mit EFS abgleichen**: zeigt, wer neu ist oder nicht mehr gemeldet. Wer in EFS fehlt, bleibt im Pool, bis du die Person entfernst.',
              '**Einsatzkräfte importieren**: eine Zeile je Person, etwa `Meyer Anna (SanH|H)`. Ohne **Zusammenführen** ersetzt die Liste den bisherigen Pool.',
            ],
          },
        ],
      },
      zuteilen: {
        titel: 'Zuteilen',
        bloecke: [
          'Bei einer freien Position schlägt die App passende Einsatzkräfte vor; ein Klick teilt sie zu. Du kannst auch aus dem Helferpool ziehen oder dort eine freie Position wählen.',
          'Die Farbe zeigt, ob jemand alle oder nur einen Teil der Anforderungen erfüllt. Eine unpassende Zuteilung ist möglich, die Entscheidung bleibt bei dir.',
        ],
      },
      ausgeben: {
        titel: 'Drucken, sichern, als Vorlage ablegen',
        bloecke: [
          'Die PEP lässt sich drucken, als PDF oder als JSON herunterladen. **Als Vorlage speichern** legt Posten und Positionen ohne Einsatzkräfte ab, **Vorlage importieren** übernimmt Posten aus einer Plandatei.',
          'Titel und Zeitraum gehören zum Einsatz und sind in der PEP gesperrt.',
        ],
      },
      vorlage: {
        titel: 'PEP-Vorlagen bearbeiten',
        bloecke: [
          'Vorlagen nutzen denselben Editor, aber ohne Helferpool und Einsatzleitung. Beides gibt es erst in der PEP eines Einsatzes.',
        ],
      },
    },
    siehe: ['einsaetze/efs', 'hiorg/verbinden', 'einsatz-vorlagen'],
  },
  aufbau: {
    titel: 'Aufbau: Packliste und Zettel',
    icon: 'inventory_2',
    bereich: 'Einsatzplanung',
    einleitung:
      'Der Aufbau legt fest, was in welches Fahrzeug und welchen Wagen kommt. Daraus entstehen Laufzettel, Packzettel, Aushänge und Kistenschilder.',
    abschnitte: {
      einheiten: {
        titel: 'Fahrzeuge und Wagen',
        bloecke: [
          'Der Baum links zeigt Fahrzeuge, Wagen und ihre Kisten. Lege unten ein Fahrzeug, einen freien Wagen oder einen Wagen in einem Fahrzeug an. Jede Einheit hat Farbe, Foto und Anweisung; die Farbe findest du auf allen ihren Zetteln wieder.',
          'Verschieben geht durch Ziehen am Griff. Einen Wagen rückst du nach rechts in das Fahrzeug darüber ein und nach links wieder heraus. Mit der Tastatur: Zeile anwählen, dann Alt und Pfeiltasten.',
        ],
      },
      inhalt: {
        titel: 'Einpacken',
        bloecke: [
          {
            punkte: [
              '**Kiste aus Stammdaten** und **Artikel** kommen aus dem Bestand und bringen ihr Lager mit.',
              '**Neuer Artikel (frei)** und **Neue Kiste (frei)** gelten nur für diesen Aufbau. Wähle ein Quelllager, damit der Zettel sagt, wo sie zu holen sind.',
              'Freie Einträge lassen sich über das Symbol an der Zeile in den Artikelkatalog beziehungsweise die Kisten-Stammdaten übernehmen. Das gilt dort sofort.',
              'Über die Symbole an der Zeile legst du einen Artikel in eine Kiste oder verschiebst ihn in eine andere Einheit.',
            ],
          },
        ],
      },
      kisten: {
        titel: 'Kisten im Aufbau',
        bloecke: [
          'Eine Kiste wird mit ihrem Inhalt kopiert. Spätere Änderungen an den Stammdaten wirken nicht von selbst: **weicht von den Stammdaten ab** zeigt den Unterschied, **Übernehmen** holt den aktuellen Stand.',
          'Mit **Standard-Kiste** kennzeichnest du eine Kiste ohne erfassten Inhalt, deren Bestückung bekannt ist. Die Prüfung meldet sie dann nicht, ihr Packzettel enthält aber auch keine Liste zum Abhaken.',
        ],
      },
      pruefung: {
        titel: 'Prüfung und Aushang',
        bloecke: [
          'Die Seitenleiste **Prüfung** nennt, was vor dem Druck fehlt, etwa Artikel ohne Lager oder Kisten ohne Inhalt. Dort stehen auch die Reihenfolge am Aushang und die allgemeinen Anweisungen.',
        ],
      },
      drucken: {
        titel: 'Drucken',
        bloecke: [
          '**Drucken** erzeugt ein Dokument in dieser Reihenfolge:',
          {
            punkte: [
              'Anweisungen',
              'Laufzettel je Fahrzeug und Wagen, sortiert nach dem Laufweg durch die Lager',
              'Packzettel je Kiste mit dem Inhalt zum Abhaken',
              'Aushang je Fahrzeug und Wagen mit Foto und Inhalt',
              'Kistenschilder',
            ],
          },
          '**Zettel je Druckseite** bestimmt die Streifenbreite. Kistenschilder und Kistenzettel gibt es im Menü auch einzeln.',
        ],
      },
      excel: {
        titel: 'In Excel bearbeiten',
        bloecke: [
          {
            schritte: [
              '**Als Excel exportieren** im Menü.',
              'Datei bearbeiten und speichern.',
              '**Aus Excel einlesen…** zeigt, was neu, geändert und entfernt ist. Bestätige die Übernahme.',
              'Mit **Speichern** sichern; bis dahin macht **Rückgängig** das Einlesen ungeschehen.',
            ],
          },
        ],
      },
      vorlage: {
        titel: 'Vorlagen und Löschen',
        bloecke: [
          '**Als neue Vorlage speichern…** legt die Packliste für spätere Einsätze ab. **Aufbau löschen…** entfernt nur die Packliste, der Einsatz bleibt.',
        ],
      },
    },
    siehe: ['lager-artikel', 'einsatz-vorlagen'],
  },
} satisfies Record<string, HilfeKapitel>;
