import { Injectable, inject } from '@angular/core';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';

const PFAD = '/api/personal/fuehrerschein-angaben';

/** Obergrenze des Workers (`BEHOERDE_MAX_LAENGE` in `worker/src/fuehrerschein-angaben.ts`). */
export const BEHOERDE_MAX_LAENGE = 100;

interface FuehrerscheinAngabe {
  hiorgId: string;
  ausstellungsbehoerde: string;
}

function istAngabe(wert: unknown): wert is FuehrerscheinAngabe {
  if (typeof wert !== 'object' || wert === null) return false;
  const objekt = wert as Record<string, unknown>;
  return (
    typeof objekt['hiorgId'] === 'string' && typeof objekt['ausstellungsbehoerde'] === 'string'
  );
}

/**
 * Zusatzangaben zum Führerschein, die HiOrg nicht liefert, je HiOrg-Id. Name, Nummer und Datum
 * kommen weiter ausschließlich von HiOrg und werden nie mitgeschickt.
 */
@Injectable({ providedIn: 'root' })
export class FuehrerscheinAngabenService {
  private readonly worker = inject(WorkerClient);

  /** Ausstellende Behörde je HiOrg-Id, alle Personen in einem Aufruf. */
  async laden(): Promise<ReadonlyMap<string, string>> {
    const antwort = await this.worker.json<{ angaben?: unknown } | null>(PFAD);
    const angaben = antwort?.angaben;
    if (!Array.isArray(angaben) || !angaben.every(istAngabe)) {
      throw new WorkerFehler('Der Server hat keine gültigen Führerscheinangaben geliefert.', 502);
    }
    return new Map(angaben.map((angabe) => [angabe.hiorgId, angabe.ausstellungsbehoerde]));
  }

  /** `null` löscht die Angabe. */
  async behoerdeSetzen(hiorgId: string, behoerde: string | null): Promise<void> {
    await this.worker.json<unknown>(`${PFAD}/${encodeURIComponent(hiorgId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ausstellungsbehoerde: behoerde }),
    });
  }
}
