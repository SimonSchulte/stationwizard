import type { HilfeKapitel } from '../hilfe.model';

export const KALENDER = {
  kalender: {
    titel: 'Kalender',
    icon: 'calendar_month',
    bereich: 'Kalender',
    seite: '/kalender',
    einleitung:
      'Der Jahresplan für Ausbildung und Dienste. HiOrg-Termine werden zusätzlich eingeblendet und sind als solche gekennzeichnet.',
    abschnitte: {
      ansichten: {
        titel: 'Ansichten',
        bloecke: [
          {
            punkte: [
              '**Monat**: Monatsraster; ein Klick auf einen Tag zeigt rechts seine Agenda.',
              '**Liste**: nach Kalenderwochen, nur Tage mit Einträgen oder Lücken, filterbar nach Kategorie und Typ. Am Handy ist das die Startansicht; die Filter stehen dort hinter **Filter**.',
              '**KatS**: alle KatS-Ausbildungen des Jahres und die Themen ohne Termin.',
              '**Jahr**: nur die Diensttage oder **Alle Termine**. Ein Klick auf einen Tag öffnet den Monat.',
            ],
          },
          'Eine Uhrzeit steht nur dort, wo sie vom üblichen Dienstabend (19:00 bis 22:30) abweicht.',
        ],
      },
      termine: {
        titel: 'Termine anlegen und verschieben',
        bloecke: [
          {
            schritte: [
              'Wähle **Termin** oder das Plus an einem Tag. Am Handy steht es in der Liste unter dem Datum.',
              'Trage Thema, Rolle, Verantwortliche und Datum ein. **Mehrtägig** und **KatS-Ausbildungsplan** klappst du nur bei Bedarf auf.',
              'Bestätige mit **Übernehmen** und sichere den Plan mit **Speichern** (Strg+S).',
            ],
          },
          'Termine verschiebst du durch Ziehen oder im Menü der Karte mit **Verschieben nach Datum …**. Über dasselbe Menü legst du einen Termin zurück in die offenen Ideen oder löschst ihn. **Rückgängig** (Strg+Z) und **Wiederherstellen** (Strg+Umschalt+Z) gelten für alle Planänderungen.',
        ],
      },
      luecken: {
        titel: 'Lücken und Farben',
        bloecke: [
          {
            punkte: [
              'Rot gestrichelt: Diensttag ohne Ausbildung.',
              'Grau: Feiertag.',
              'Blau: HiOrg-Dienst, grün: HiOrg-Veranstaltung.',
              'Warndreieck: Der Name in HiOrg weicht vom Plan ab.',
              'Pfeil ↳: Folgetag eines mehrtägigen Eintrags.',
            ],
          },
          'In der Jahresansicht zählt die Zahl am Monat die belegten Diensttage ohne Feiertage.',
        ],
      },
      'hiorg-abgleich': {
        titel: 'Mit HiOrg abgleichen',
        bloecke: [
          'Weicht ein HiOrg-Name vom Thema im Plan ab, hast du zwei Wege: **Namen übernehmen** ändert den Plan, **In HiOrg öffnen** führt zum Termin, um ihn dort zu ändern. Fehlt der Termin im Plan, legt **Als Termin in den Jahresplan** ihn an.',
          'Über **HiOrg** in der Leiste (am Handy hinter **Filter**) zeigst du die HiOrg-Termine einzeln, gesammelt oder gar nicht. Abweichende Namen bleiben immer einzeln sichtbar.',
        ],
      },
      ideen: {
        titel: 'Offene Ideen',
        bloecke: [
          'Themen ohne Datum sammelst du in der Seitenleiste. Ziehe eine Idee auf einen Tag oder wähle im Menü der Karte **Datum zuweisen** oder **Auf nächste Lücke legen**. Sortieren per Ziehen geht nur ohne Filter.',
        ],
      },
      kats: {
        titel: 'KatS-A-Plan und Auswertung',
        bloecke: [
          'Der Reiter **KatS-A-Plan** zeigt je Thema, ob es eingeplant ist, als Idee vorliegt oder offen ist. Den Bezug setzt du im Termin unter **KatS-Ausbildungsplan**.',
          'Die **Auswertung** zeigt Belegung der Diensttage, Verteilung auf Rollen und Monate, Abdeckung des KatS-A-Plans und offene Punkte wie fehlende Ausbilder.',
        ],
      },
      ausgeben: {
        titel: 'Drucken und herunterladen',
        bloecke: [
          'In der Ansicht **Jahr** druckst du den Plan oder lädst ihn als PDF oder Excel: die Diensttage auf einer Seite A4 quer, **Alle Termine** mit einem Monat je Seite.',
          '**Excel-Kopie herunterladen** im Menü sichert den ganzen Kalender als Datei. Gearbeitet wird immer in der Datenbank; die Kopie lässt sich nicht wieder öffnen.',
        ],
      },
      einstellungen: {
        titel: 'Jahre, Diensttag und Feiertage',
        bloecke: [
          'Ein neues Jahr legst du in der Jahresauswahl an; es beginnt ohne Ideen und KatS-Themen. Diensttag und Bundesland für die Feiertage stehen im Menü unter **Einstellungen**.',
        ],
      },
    },
    siehe: ['jahresuebernahme', 'speichern/konflikt'],
  },
  jahresuebernahme: {
    titel: 'Jahresübernahme',
    icon: 'event_repeat',
    bereich: 'Kalender',
    seite: '/kalender/uebernahme',
    einleitung:
      'Jedes Jahr hat seine eigene Ideensammlung und seinen eigenen KatS-Ausbildungsplan. Hier kopierst du, was in einem anderen Jahr weiterlaufen soll; das Quelljahr bleibt unverändert.',
    abschnitte: {
      ablauf: {
        titel: 'Übernehmen',
        bloecke: [
          {
            schritte: [
              'Wähle Quell- und Zieljahr. Das Zieljahr muss im Kalender bereits angelegt sein.',
              'Wähle die Ideen und KatS-Themen aus. Was im Zieljahr schon vorhanden ist, ist markiert und abgewählt.',
              'Übernimm die Auswahl und wähle danach im Kalender **Speichern**.',
            ],
          },
          'Verweist eine Idee auf ein mitübernommenes KatS-Thema, zeigt sie im Zieljahr auf dessen Kopie. Ohne das Thema bleibt nur sein Titel an der Idee stehen.',
        ],
      },
    },
  },
} satisfies Record<string, HilfeKapitel>;
