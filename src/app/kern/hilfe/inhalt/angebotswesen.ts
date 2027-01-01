import type { HilfeKapitel } from '../hilfe.model';

export const ANGEBOTSWESEN = {
  angebote: {
    titel: 'Angebote kalkulieren',
    icon: 'request_quote',
    bereich: 'Angebotswesen',
    seite: '/angebotswesen/angebote',
    einleitung:
      'Ein Angebot besteht aus Schichten mit Einsatzkräften und Fahrzeugen. Die Kostenaufstellung rechnet live mit.',
    abschnitte: {
      schichten: {
        titel: 'Schichten und Positionen',
        bloecke: [
          {
            schritte: [
              'Lege je Kalendertag eine Schicht mit Beginn und Ende an. Ein Dienst über Mitternacht braucht zwei Schichten.',
              'Füge Positionen aus dem Preiskatalog oder als **Manuelle Position** hinzu. Einsatzkräfte zählen je Stunde, Fahrzeuge pauschal je Schicht.',
              'Kopiere ähnliche Tage mit **Schicht duplizieren**.',
            ],
          },
          'Preise werden beim Hinzufügen kopiert: Du kannst sie im Angebot anpassen, und spätere Änderungen am Preiskatalog wirken nicht zurück.',
        ],
      },
      summe: {
        titel: 'Pauschalen und Summe',
        bloecke: [
          {
            punkte: [
              '**Materialpauschale pro Dienst** kommt einmalig zur Summe hinzu.',
              '**Pauschalpreis** ersetzt die Gesamtsumme. Die Einzelpositionen und die errechnete Summe bleiben sichtbar.',
            ],
          },
        ],
      },
      word: {
        titel: 'In Word übernehmen',
        bloecke: [
          '**Als Word-Tabelle kopieren** legt die Kostenaufstellung in die Zwischenablage; füge sie in Word mit Strg+V ein.',
        ],
      },
    },
    siehe: ['preiskatalog'],
  },
  preiskatalog: {
    titel: 'Preiskatalog',
    icon: 'sell',
    bereich: 'Angebotswesen',
    seite: '/angebotswesen/preiskatalog',
    einleitung:
      'Hier stehen die Preise, aus denen Angebote zusammengestellt werden: Einsatzkräfte je Stunde, Fahrzeuge als Pauschale je Schicht.',
    abschnitte: {
      pflegen: {
        titel: 'Preise pflegen',
        bloecke: [
          'Jede Änderung wird sofort gespeichert. Bestehende Angebote behalten ihre Preise, auch wenn du einen Eintrag änderst oder löschst.',
        ],
      },
    },
    siehe: ['angebote'],
  },
} satisfies Record<string, HilfeKapitel>;
