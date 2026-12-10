import { Injectable, inject } from '@angular/core';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';
import { Beladung, GespeicherteBeladung } from '../models/beladung.model';
import { istGespeicherteBeladung } from '../services/beladung-pruefung';
import { BeladungAbrufPuffer } from './beladung-abruf-puffer';
import {
  BeladungFahrzeugVergebenFehler,
  BeladungKonfliktFehler,
  BeladungNameVergebenFehler,
  BeladungStorage,
} from './beladung-storage';

const PFAD = '/api/einsatzplanung/beladungen';

/**
 * Adapter gegen die Beladungs-Endpunkte. Prüft jede Antwort, bevor sie an die Fachschicht geht, und
 * übersetzt 412 und die festen Codes des Workers in eigene Fehlertypen. Die Liste kommt in einem
 * Aufruf und wird gepuffert; jeder eigene Schreibzugriff verwirft den Puffer.
 */
@Injectable({ providedIn: 'root' })
export class ApiBeladungStorage implements BeladungStorage {
  readonly bezeichnung = 'Beladung (Worker/D1)';

  private readonly worker = inject(WorkerClient);
  private readonly puffer = inject(BeladungAbrufPuffer);

  ladeBeladungen(): Promise<GespeicherteBeladung[]> {
    return this.puffer.beladungen.hole('alle', async () => {
      const antwort = await this.worker.json<{ beladungen?: unknown }>(PFAD);
      return Array.isArray(antwort.beladungen)
        ? antwort.beladungen.filter(istGespeicherteBeladung)
        : [];
    });
  }

  async speichereBeladung(
    beladung: Beladung,
    version: number | null,
  ): Promise<GespeicherteBeladung> {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (version === null) headers.set('If-None-Match', '*');
    else headers.set('If-Match', `"${version}"`);
    try {
      const antwort = await this.worker.json<unknown>(
        version === null ? PFAD : `${PFAD}/${beladung.id}`,
        { method: version === null ? 'POST' : 'PUT', headers, body: JSON.stringify(beladung) },
      );
      if (!istGespeicherteBeladung(antwort)) {
        throw new WorkerFehler('Der Server hat eine ungültige Beladung geliefert.', 502);
      }
      return antwort;
    } catch (ursache) {
      throw uebersetze(ursache);
    } finally {
      this.puffer.verwerfen();
    }
  }

  async loescheBeladung(id: string, version: number): Promise<void> {
    try {
      await this.worker.anfragen(`${PFAD}/${id}`, {
        method: 'DELETE',
        headers: new Headers({ 'If-Match': `"${version}"` }),
      });
    } catch (ursache) {
      throw uebersetze(ursache);
    } finally {
      this.puffer.verwerfen();
    }
  }
}

function uebersetze(ursache: unknown): unknown {
  if (!(ursache instanceof WorkerFehler)) return ursache;
  if (ursache.status === 412) return new BeladungKonfliktFehler();
  if (ursache.diagnose === 'EINSATZPLANUNG_NAME_VERGEBEN') return new BeladungNameVergebenFehler();
  if (ursache.diagnose === 'EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN') {
    return new BeladungFahrzeugVergebenFehler();
  }
  return ursache;
}
