import type { HilfeKapitel } from '../hilfe.model';

export const MATERIAL = {
  material: {
    titel: 'Materialverwaltung',
    icon: 'medical_services',
    bereich: 'Material',
    seite: '/material',
    einleitung:
      'Behälter sind einzeln geführte Ausrüstungsstücke eines Fahrzeugs, etwa jeder einzelne Notfallrucksack. Jeder wird nach seiner Prüfvorlage für sich geprüft.',
    abschnitte: {
      behaelter: {
        titel: 'Behälter anlegen und pflegen',
        bloecke: [
          'Gib Bezeichnung, Fahrzeug und Prüfvorlage an. Ein Wechsel der Vorlage wirkt nur auf künftige Checks.',
          'Löschen geht nur, solange noch kein Check erfasst wurde, denn Checks sind Nachweise.',
        ],
      },
      qr: {
        titel: 'QR-Code für die Prüfung ohne Anmeldung',
        bloecke: [
          'Wer den Code scannt, kann den Behälter ohne Anmeldung prüfen und melden. Gültig wird die Prüfung erst nach der Freigabe.',
          {
            hinweis:
              'Der Aufkleber ist ein Zugangsmerkmal. **Prüfcode erneuern** macht alle gedruckten Aufkleber dieses Behälters ungültig.',
          },
        ],
      },
    },
    siehe: ['fahrzeugcheck', 'pruefvorlagen'],
  },
  fahrzeugcheck: {
    titel: 'Fahrzeugcheck durchführen',
    icon: 'fact_check',
    bereich: 'Material',
    einleitung:
      'Ein Check geht einen Behälter Fach für Fach durch und hält Fehlmengen, Unbrauchbares und Verfallsdaten fest.',
    abschnitte: {
      durchfuehren: {
        titel: 'Prüfen',
        bloecke: [
          {
            schritte: [
              'Öffne ein Fach und tippe jede vollständige Position ab.',
              'Weicht etwas ab, klappe die Position auf und stelle die tatsächliche Menge ein oder melde sie als unbrauchbar.',
              'Hake den Rest des Fachs mit **Rest vollständig** ab. Bereits erfasste Abweichungen bleiben erhalten, und du kannst es zurücknehmen.',
              'Wähle **Check abschließen**.',
            ],
          },
          'Ein abgeschlossener Check lässt sich nicht mehr ändern. **Alles auf Soll setzen** im Menü hakt alle Fächer auf einmal ab, nutze es nur nach vollständiger Durchsicht.',
        ],
      },
      verfall: {
        titel: 'Verfallsdaten',
        bloecke: [
          'Mit **Verfallsdaten erfassen** erscheint das Feld bei Artikeln, die ein Datum tragen. Haben mehrere Stücke verschiedene Daten, wähle **Je Stück erfassen**. Gewarnt wird ab 90 Tagen vor Ablauf. Ein leeres Datum verhindert den Abschluss nicht.',
        ],
      },
      zwischenstand: {
        titel: 'Unterbrechen und fortsetzen',
        bloecke: [
          'Deine Eingaben bleiben automatisch sieben Tage auf diesem Gerät. **Zwischenstand speichern** legt sie zusätzlich in deinem Konto ab, damit du auf einem anderen Gerät weitermachen kannst. Beim nächsten Öffnen geht es dort weiter; **Verwerfen** beginnt neu.',
        ],
      },
      belege: {
        titel: 'Belege nach dem Check',
        bloecke: [
          'Nach dem Abschluss öffnet sich das Ergebnis. Unter **Belege** stehen Bestellschein (Fehlmengen) und die Mängelanzeigen für Land und SEG bereit: kopieren, herunterladen oder per Mail senden. Ohne eigene Angabe geht die Mail an den hinterlegten Empfänger.',
        ],
      },
      oeffentlich: {
        titel: 'Ohne Anmeldung prüfen',
        bloecke: [
          'Über den QR-Code am Behälter läuft der Check genauso, du gibst zusätzlich deinen Namen an. Der Zwischenstand bleibt 24 Stunden und nur auf diesem Gerät.',
        ],
      },
    },
    siehe: ['freigabe-checks', 'systemkonfiguration/email'],
  },
  pruefvorlagen: {
    titel: 'Prüfvorlagen',
    icon: 'checklist',
    bereich: 'Material',
    seite: '/verwaltung/pruefvorlagen',
    einleitung:
      'Eine Prüfvorlage ist die Soll-Liste eines Behältertyps mit Fächern, Artikeln und Sollmengen.',
    abschnitte: {
      pflegen: {
        titel: 'Vorlage pflegen',
        bloecke: [
          {
            punkte: [
              '**Herkunft** entscheidet über die Mängelanzeige: „Land“ und „SEG+Land“ stehen in der für das Land, „SEG“ in der für die SEG.',
              '**Verfallsdatum** blendet beim Check das Datumsfeld ein.',
              '**Grundlage** erscheint als Fußzeile der Belege.',
            ],
          },
          'Jeder Check speichert seine eigene Kopie der Liste. Änderungen hier verändern deshalb keinen bereits durchgeführten Check. Eine Vorlage, die noch ein Behälter nutzt, lässt sich nicht löschen.',
        ],
      },
    },
    siehe: ['material'],
  },
} satisfies Record<string, HilfeKapitel>;
