import { Injectable, inject, signal } from '@angular/core';
import type { HiorgEintrag } from '../ausbildung/models/hiorg-kalender.model';
import { leseHiorgAntwort } from '../ausbildung/services/hiorg-kalender-parser';
import { monatMitAbstand } from '../einsatz/services/hiorg-veranstaltungen';
import { AbrufPuffer } from '../kern/abruf-puffer';
import { heuteIso } from '../kern/kalender/datum';
import { WorkerClient } from '../kern/worker-client';

const ANZAHL = 5;
const GUELTIG_MS = 5 * 60_000;

/** Die nächsten Einträge ab heute, nach Beginn sortiert; laufende mehrtägige zählen mit. */
export function naechsteEintraege(
  eintraege: readonly HiorgEintrag[],
  heute: string,
  anzahl: number,
): HiorgEintrag[] {
  return eintraege
    .filter((eintrag) => eintrag.ende >= heute)
    .sort((a, b) => `${a.beginn} ${a.beginnZeit}`.localeCompare(`${b.beginn} ${b.beginnZeit}`))
    .slice(0, anzahl);
}

/**
 * Die nächsten Dienste und Termine für die Startseite, aus einem einzigen, fünf Minuten
 * gepufferten Abruf des HiOrg-Kalenders. Ein Ausfall stört die Startseite nicht: der Abschnitt
 * sagt es in einem Satz, eine Meldung erscheint dafür bewusst nicht.
 */
@Injectable({ providedIn: 'root' })
export class NaechsteDienste {
  private readonly worker = inject(WorkerClient);
  private readonly puffer = new AbrufPuffer<HiorgEintrag[]>(GUELTIG_MS);

  readonly eintraege = signal<readonly HiorgEintrag[]>([]);
  readonly zustand = signal<'laedt' | 'geladen' | 'nicht-verfuegbar'>('laedt');

  async laden(): Promise<void> {
    const heute = heuteIso();
    const monat = monatMitAbstand(heute, 2);
    try {
      const alle = await this.puffer.hole(monat, async () => {
        const antwort = await this.worker.json<unknown>(
          `/api/hiorg/kalender?monat=${encodeURIComponent(monat)}`,
        );
        return leseHiorgAntwort(antwort).eintraege;
      });
      this.eintraege.set(naechsteEintraege(alle, heute, ANZAHL));
      this.zustand.set('geladen');
    } catch {
      this.zustand.set('nicht-verfuegbar');
    }
  }
}
