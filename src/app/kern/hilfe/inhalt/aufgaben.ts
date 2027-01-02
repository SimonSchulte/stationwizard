import type { HilfeKapitel } from '../hilfe.model';

export const AUFGABEN = {
  aufgaben: {
    titel: 'Offene Aufgaben',
    icon: 'task_alt',
    bereich: 'Offene Aufgaben',
    seite: '/aufgaben',
    einleitung:
      'Sammelt alles, was auf deine Entscheidung wartet. Du siehst nur Aufgaben, für die du zuständig bist.',
    abschnitte: {
      arten: {
        titel: 'Was hier erscheint',
        bloecke: [
          {
            punkte: [
              'Kilometermeldungen, die ohne Anmeldung eingegangen sind.',
              'Fahrzeugchecks, die ohne Anmeldung eingegangen sind.',
              'Meldungen, die du unterschreiben sollst.',
            ],
          },
          'Ein Klick öffnet die passende Seite. Ist die Aufgabe erledigt, verschwindet sie von selbst.',
        ],
      },
    },
    siehe: ['freigabe-kilometer', 'freigabe-checks', 'schadensmeldung/unterschriften', 'rollen'],
  },
  'freigabe-kilometer': {
    titel: 'Kilometermeldungen freigeben',
    icon: 'speed',
    bereich: 'Offene Aufgaben',
    seite: '/aufgaben/kilometermeldungen',
    einleitung:
      'Meldungen über den QR-Code ohne Anmeldung zählen erst nach deiner Freigabe als Kilometerstand.',
    abschnitte: {
      ablauf: {
        titel: 'Prüfen und entscheiden',
        bloecke: [
          'Vergleiche den gemeldeten Stand mit dem letzten bekannten. **Freigeben** macht daraus eine Ablesung, **Ablehnen** verwirft die Meldung mit einem Grund.',
          'Als erfassende Person steht danach du in der Fahrzeugakte, daneben der selbst angegebene Name. Freigeben dürfen die Zugführung und die Gruppenführung der Fahrzeuggruppe.',
        ],
      },
    },
    siehe: ['kilometer-erfassen/oeffentlich', 'rollen'],
  },
  'freigabe-checks': {
    titel: 'Fahrzeugchecks freigeben',
    icon: 'fact_check',
    bereich: 'Offene Aufgaben',
    seite: '/aufgaben/fahrzeugchecks',
    einleitung:
      'Prüfungen über den QR-Code am Behälter zählen erst nach deiner Freigabe als gültiger Check.',
    abschnitte: {
      ablauf: {
        titel: 'Prüfen und entscheiden',
        bloecke: [
          'Sieh dir mit **Abweichungen ansehen** an, was gemeldet wurde. Du kannst mehrere Prüfungen auswählen und zusammen freigeben; scheitert eine, werden die übrigen trotzdem freigegeben. **Ablehnen** verlangt einen Grund.',
          'Als erfassende Person steht danach du am Check, daneben der selbst angegebene Name. Freigeben dürfen die Zugführung und die Gruppenführung der Fahrzeuggruppe.',
        ],
      },
    },
    siehe: ['fahrzeugcheck/oeffentlich', 'rollen'],
  },
} satisfies Record<string, HilfeKapitel>;
