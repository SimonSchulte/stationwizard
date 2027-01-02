import { Injectable, computed, inject, signal } from '@angular/core';
import { HiorgPersonalService } from '../../kern/hiorg/hiorg-personal.service';
import {
  FuehrerscheinAngabenService,
  istVonHeute,
  type FuehrerscheinPruefung,
} from './fuehrerschein-angaben.service';

/**
 * Zustand der beiden Prüfspalten der Führerscheinliste: in der App erfasste Prüfungen und die in
 * HiOrg dokumentierte letzte Führerscheinüberprüfung. Beides nur je HiOrg-Id, ohne Namen.
 */
@Injectable({ providedIn: 'root' })
export class FuehrerscheinPruefungenStore {
  private readonly angaben = inject(FuehrerscheinAngabenService);
  private readonly hiorg = inject(HiorgPersonalService);

  /** `null`, solange die Angaben nicht geladen sind; dann lässt sich auch nichts erfassen. */
  readonly erfasst = signal<ReadonlyMap<string, FuehrerscheinPruefung> | null>(null);
  readonly laufend = signal<ReadonlySet<string>>(new Set());
  /** Personen, deren Prüfung nicht gespeichert werden konnte; sie bleiben bis zum Erfolg stehen. */
  readonly nichtGespeichert = signal<ReadonlySet<string>>(new Set());
  readonly fehler = signal('');

  /** Datum je Person oder `null` ohne Eintrag; eine fehlende Person wurde nicht beantwortet. */
  readonly inHiorg = signal<ReadonlyMap<string, string | null>>(new Map());
  readonly hiorgLaedt = signal(false);
  readonly hiorgFehler = signal('');
  readonly heuteErfasst = computed(
    () => [...(this.erfasst()?.values() ?? [])].filter(istVonHeute).length,
  );

  private readonly laeufe = new Set<Promise<void>>();
  private hiorgLauf = 0;

  /** Wartet, bis keine Erfassung mehr läuft, damit ein Neuladen sie nicht überschreibt. */
  async ruhe(): Promise<void> {
    await Promise.all(this.laeufe);
  }

  erfassen(id: string): Promise<void> {
    if (istVonHeute(this.erfasst()?.get(id) ?? null)) return Promise.resolve();
    return this.schreiben(id, () => this.angaben.pruefungErfassen(id), true);
  }

  zuruecknehmen(id: string): Promise<void> {
    return this.schreiben(id, () => this.angaben.pruefungZuruecknehmen(id), false);
  }

  async erneutSpeichern(): Promise<void> {
    await Promise.all([...this.nichtGespeichert()].map((id) => this.erfassen(id)));
  }

  private async schreiben(
    id: string,
    aufruf: () => Promise<FuehrerscheinPruefung | null>,
    erfassung: boolean,
  ): Promise<void> {
    if (this.laufend().has(id) || this.erfasst() === null) return;
    this.laufend.update((alt) => new Set(alt).add(id));
    const lauf = (async () => {
      try {
        const stand = await aufruf();
        this.erfasst.update((alt) => {
          const neu = new Map(alt);
          if (stand) neu.set(id, stand);
          else neu.delete(id);
          return neu;
        });
        this.nichtGespeichert.update((alt) => ohne(alt, id));
        this.fehler.set('');
      } catch (fehler) {
        this.fehler.set(fehler instanceof Error ? fehler.message : 'Unbekannter Fehler.');
        if (erfassung) this.nichtGespeichert.update((alt) => new Set(alt).add(id));
      } finally {
        this.laufend.update((alt) => ohne(alt, id));
      }
    })();
    this.laeufe.add(lauf);
    await lauf;
    this.laeufe.delete(lauf);
  }

  /** Lädt die HiOrg-Spalte blockweise nach; ein neuer Aufruf löst den laufenden ab. */
  async hiorgLaden(ids: readonly string[]): Promise<void> {
    const lauf = ++this.hiorgLauf;
    this.inHiorg.set(new Map());
    this.hiorgFehler.set('');
    this.hiorgLaedt.set(ids.length > 0);
    try {
      for await (const block of this.hiorg.fuehrerscheinpruefungenLaden(ids)) {
        if (lauf !== this.hiorgLauf) return;
        this.inHiorg.update((alt) => new Map([...alt, ...block]));
      }
    } catch (fehler) {
      if (lauf !== this.hiorgLauf) return;
      this.hiorgFehler.set(fehler instanceof Error ? fehler.message : 'HiOrg antwortet nicht.');
    } finally {
      if (lauf === this.hiorgLauf) this.hiorgLaedt.set(false);
    }
  }
}

function ohne(menge: ReadonlySet<string>, id: string): ReadonlySet<string> {
  return new Set([...menge].filter((wert) => wert !== id));
}
