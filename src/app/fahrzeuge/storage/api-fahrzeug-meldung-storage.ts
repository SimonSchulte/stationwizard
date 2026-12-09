import { Injectable, inject } from '@angular/core';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';
import { MeldungsArt, MeldungsQuittung } from '../models/fahrzeug-meldung.model';
import { istMeldungsQuittung } from '../services/fahrzeug-meldung-pruefung';
import { VersandNichtMoeglichFehler } from './km-bericht-storage';

/**
 * Adapter gegen `POST /api/fahrzeuge/<UUID>/meldung`. Der Körper trägt nur Art und Grund; Mailtext
 * und Empfänger bestimmt der Worker aus der Systemkonfiguration.
 */
@Injectable({ providedIn: 'root' })
export class ApiFahrzeugMeldungStorage {
  private readonly worker = inject(WorkerClient);

  async sende(fahrzeugId: string, art: MeldungsArt, grund: string): Promise<MeldungsQuittung> {
    try {
      const antwort = await this.worker.json<unknown>(`/api/fahrzeuge/${fahrzeugId}/meldung`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(grund.trim() === '' ? { art } : { art, grund: grund.trim() }),
      });
      if (!istMeldungsQuittung(antwort)) {
        throw new WorkerFehler('Der Server hat den Versand nicht bestätigt.', 502);
      }
      return antwort;
    } catch (ursache) {
      // 409 (keine Adresse) und 503 (Versandweg nicht eingerichtet) sind offene Einstellungen,
      // keine Störung: die Oberfläche zeigt dafür auf die Systemkonfiguration.
      if (ursache instanceof WorkerFehler && (ursache.status === 409 || ursache.status === 503)) {
        throw new VersandNichtMoeglichFehler(
          ursache.status === 409
            ? 'Es ist keine Empfängeradresse hinterlegt.'
            : 'Der gewählte Versandweg ist am Worker nicht eingerichtet.',
        );
      }
      throw ursache;
    }
  }
}
