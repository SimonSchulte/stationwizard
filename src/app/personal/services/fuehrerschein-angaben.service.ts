import { Injectable, inject } from '@angular/core';
import { heuteIso, lokalesDatumZuIso } from '../../kern/kalender/datum';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';

const PFAD = '/api/personal/fuehrerschein-angaben';
const SENDEN_PFAD = '/api/personal/fuehrerschein-kontrollliste/senden';

/** Obergrenze des Workers (`BEHOERDE_MAX_LAENGE` in `worker/src/fuehrerschein-angaben.ts`). */
export const BEHOERDE_MAX_LAENGE = 100;

/** Zeitpunkt und E-Mail-Adresse der letzten Erfassung; beides setzt der Worker. */
export interface FuehrerscheinPruefung {
  am: string;
  von: string;
}

export interface FuehrerscheinAngaben {
  behoerden: ReadonlyMap<string, string>;
  pruefungen: ReadonlyMap<string, FuehrerscheinPruefung>;
}

interface FuehrerscheinAngabe {
  hiorgId: string;
  ausstellungsbehoerde: string | null;
  geprueftAm: string | null;
  geprueftVon: string | null;
}

/** Lokaler Kalendertag der Prüfung (`JJJJ-MM-TT`). */
export function pruefTag(pruefung: FuehrerscheinPruefung): string {
  return lokalesDatumZuIso(new Date(pruefung.am));
}

export function istVonHeute(pruefung: FuehrerscheinPruefung | null): boolean {
  return pruefung !== null && pruefTag(pruefung) === heuteIso();
}

const istTextOderNull = (wert: unknown): wert is string | null =>
  wert === null || typeof wert === 'string';

/** `undefined` bei ungültiger Form. */
function lesePruefung(wert: unknown): FuehrerscheinPruefung | null | undefined {
  if (typeof wert !== 'object' || wert === null) return undefined;
  const { geprueftAm: am, geprueftVon: von } = wert as Record<string, unknown>;
  if (am === null) return null;
  return typeof am === 'string' && !Number.isNaN(Date.parse(am)) && typeof von === 'string'
    ? { am, von }
    : undefined;
}

function istAngabe(wert: unknown): wert is FuehrerscheinAngabe {
  if (typeof wert !== 'object' || wert === null) return false;
  const objekt = wert as Record<string, unknown>;
  return (
    typeof objekt['hiorgId'] === 'string' &&
    istTextOderNull(objekt['ausstellungsbehoerde']) &&
    lesePruefung(wert) !== undefined
  );
}

/**
 * Zusatzangaben zum Führerschein, die HiOrg nicht liefert, je HiOrg-Id. Name, Nummer und Datum
 * kommen weiter ausschließlich von HiOrg und werden nie mitgeschickt.
 */
@Injectable({ providedIn: 'root' })
export class FuehrerscheinAngabenService {
  private readonly worker = inject(WorkerClient);

  /** Behörden und erfasste Prüfungen je HiOrg-Id, alle Personen in einem Aufruf. */
  async laden(): Promise<FuehrerscheinAngaben> {
    const antwort = await this.worker.json<{ angaben?: unknown } | null>(PFAD);
    const angaben = antwort?.angaben;
    if (!Array.isArray(angaben) || !angaben.every(istAngabe)) {
      throw new WorkerFehler('Der Server hat keine gültigen Führerscheinangaben geliefert.', 502);
    }
    const behoerden = new Map<string, string>();
    const pruefungen = new Map<string, FuehrerscheinPruefung>();
    for (const angabe of angaben) {
      if (angabe.ausstellungsbehoerde) behoerden.set(angabe.hiorgId, angabe.ausstellungsbehoerde);
      const pruefung = lesePruefung(angabe);
      if (pruefung) pruefungen.set(angabe.hiorgId, pruefung);
    }
    return { behoerden, pruefungen };
  }

  /** Erfasst die Prüfung mit Serverzeit; ein zweites Mal am selben Tag ändert nichts. */
  pruefungErfassen(hiorgId: string): Promise<FuehrerscheinPruefung | null> {
    return this.pruefungSchreiben(hiorgId, 'PUT');
  }

  /** Nimmt eine heute erfasste Prüfung zurück und liefert die vorherige, sofern es eine gab. */
  pruefungZuruecknehmen(hiorgId: string): Promise<FuehrerscheinPruefung | null> {
    return this.pruefungSchreiben(hiorgId, 'DELETE');
  }

  private async pruefungSchreiben(
    hiorgId: string,
    method: 'PUT' | 'DELETE',
  ): Promise<FuehrerscheinPruefung | null> {
    const pruefung = lesePruefung(
      await this.worker.json<unknown>(`${PFAD}/${encodeURIComponent(hiorgId)}/pruefung`, {
        method,
      }),
    );
    if (pruefung === undefined) {
      throw new WorkerFehler('Der Server hat keinen gültigen Prüfstand geliefert.', 502);
    }
    return pruefung;
  }

  /** Sendet alle ab diesem Tag Geprüften an den Empfänger aus der Systemkonfiguration. */
  async kontrolllisteSenden(seit: string): Promise<{ gesendetAn: string; anzahl: number }> {
    const antwort = await this.worker.json<Record<string, unknown> | null>(SENDEN_PFAD, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seit }),
    });
    const gesendetAn = antwort?.['gesendetAn'];
    const anzahl = antwort?.['anzahl'];
    if (typeof gesendetAn !== 'string' || typeof anzahl !== 'number') {
      throw new WorkerFehler('Der Server hat den Versand nicht bestätigt.', 502);
    }
    return { gesendetAn, anzahl };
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
