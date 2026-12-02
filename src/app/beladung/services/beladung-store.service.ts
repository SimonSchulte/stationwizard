import { Injectable, computed, inject, signal } from '@angular/core';
import {
  BELADUNG_GRENZEN,
  Beladung,
  BeladungInhalt,
  GespeicherteBeladung,
  LEERE_BELADUNG_INHALT,
} from '../models/beladung.model';
import { ApiBeladungStorage } from '../storage/api-beladung-storage';
import { BeladungKonfliktFehler, BeladungStorage } from '../storage/beladung-storage';
import { istBeladung, ueberschneidungen } from './beladung-pruefung';

export type BeladungSpeicherZustand = 'ruhig' | 'speichert' | 'konflikt' | 'fehler';

/** Mindestens 30 Schritte laut Vorgabe der übrigen Editoren; großzügig bemessen. */
const UNDO_TIEFE = 50;

const gleich = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function fehlermeldung(fehler: unknown): string {
  return fehler instanceof Error ? fehler.message : 'Die Beladung konnte nicht verarbeitet werden.';
}

/**
 * Zustand der Beladungen und des Editors. `entwurf` ist der bearbeitbare, `basislinie` der zuletzt
 * gespeicherte Stand; ihr Vergleich ergibt `geaendert`. Änderungen am Inhalt laufen über die reinen
 * Funktionen aus `beladung-bearbeiten.ts` und sind rückgängig machbar. Ein Speichern ist ein
 * Schreibvorgang (Free-Tier); ein 412 bewahrt den Entwurf.
 */
@Injectable({ providedIn: 'root' })
export class BeladungStoreService {
  private readonly storage: BeladungStorage = inject(ApiBeladungStorage);

  readonly beladungen = signal<GespeicherteBeladung[]>([]);
  readonly laedt = signal(false);
  readonly ladeFehler = signal('');
  /** Die Liste wurde mindestens einmal erfolgreich geladen. */
  readonly geladen = signal(false);

  readonly entwurf = signal<Beladung | null>(null);
  private readonly basislinie = signal<Beladung | null>(null);
  /** Zuletzt gespeicherte Version der geöffneten Beladung; `null` bei einer neuen. */
  readonly version = signal<number | null>(null);
  readonly nichtGefunden = signal(false);

  readonly speicherZustand = signal<BeladungSpeicherZustand>('ruhig');
  readonly speicherFehler = signal('');
  readonly konflikt = computed(() => this.speicherZustand() === 'konflikt');
  readonly speichertGerade = computed(() => this.speicherZustand() === 'speichert');

  private readonly stapel = signal<Beladung[]>([]);
  readonly kannRueckgaengig = computed(() => this.stapel().length > 0);

  readonly inhalt = computed(() => this.entwurf()?.inhalt ?? null);
  readonly istNeu = computed(() => this.entwurf() !== null && this.version() === null);
  readonly geaendert = computed(() => {
    const entwurf = this.entwurf();
    return entwurf !== null && !gleich(entwurf, this.basislinie());
  });
  /** Wagen, die sich einen Stellplatz teilen: sperrt das Speichern. */
  readonly ueberschneidungen = computed(() => {
    const inhalt = this.inhalt();
    return inhalt ? ueberschneidungen(inhalt.wagen) : [];
  });
  readonly speicherbar = computed(() => {
    const entwurf = this.entwurf();
    return (
      entwurf !== null &&
      entwurf.titel.trim() !== '' &&
      this.ueberschneidungen().length === 0 &&
      istBeladung({ ...entwurf, titel: entwurf.titel.trim() })
    );
  });

  /** Die Beladung, zu der ein Fahrzeug gehört (aus der zuletzt geladenen Liste). */
  beladungFuerFahrzeug(fahrzeugId: string): GespeicherteBeladung | null {
    return this.beladungen().find((b) => b.fahrzeugIds.includes(fahrzeugId)) ?? null;
  }

  async listeLaden(): Promise<void> {
    this.laedt.set(true);
    this.ladeFehler.set('');
    try {
      this.beladungen.set(await this.storage.ladeBeladungen());
      this.geladen.set(true);
    } catch (ursache) {
      this.ladeFehler.set(fehlermeldung(ursache));
    } finally {
      this.laedt.set(false);
    }
  }

  /** Öffnet eine gespeicherte Beladung zum Bearbeiten; `'neu'` beginnt mit einer leeren, ungespeicherten. */
  async oeffne(id: string): Promise<void> {
    this.zuruecksetzen();
    if (id === 'neu') {
      const neu: Beladung = {
        id: crypto.randomUUID(),
        titel: '',
        inhalt: structuredClone(LEERE_BELADUNG_INHALT),
        fahrzeugIds: [],
      };
      this.entwurf.set(neu);
      this.basislinie.set(structuredClone(neu));
      return;
    }
    await this.listeLaden();
    const gefunden = this.beladungen().find((b) => b.id === id);
    if (!gefunden) {
      if (!this.ladeFehler()) this.nichtGefunden.set(true);
      return;
    }
    this.uebernehmen(gefunden);
  }

  /** Verwirft den Entwurf und lädt den gespeicherten Stand derselben Beladung neu (nach einem Konflikt). */
  async neuLaden(): Promise<void> {
    const id = this.entwurf()?.id;
    if (id) await this.oeffne(this.istNeu() ? 'neu' : id);
  }

  aendern(inhalt: BeladungInhalt): void {
    const alt = this.entwurf();
    if (!alt || gleich(alt.inhalt, inhalt)) return;
    this.stapel.update((s) => [...s.slice(-(UNDO_TIEFE - 1)), structuredClone(alt)]);
    this.entwurf.set({ ...alt, inhalt });
  }

  titelSetzen(titel: string): void {
    const alt = this.entwurf();
    if (alt && alt.titel !== titel)
      this.entwurf.set({ ...alt, titel: titel.slice(0, BELADUNG_GRENZEN.titel) });
  }

  fahrzeugeSetzen(fahrzeugIds: readonly string[]): void {
    const alt = this.entwurf();
    const neu = [...new Set(fahrzeugIds)].slice(0, BELADUNG_GRENZEN.fahrzeuge);
    if (!alt || gleich(alt.fahrzeugIds, neu)) return;
    this.stapel.update((s) => [...s.slice(-(UNDO_TIEFE - 1)), structuredClone(alt)]);
    this.entwurf.set({ ...alt, fahrzeugIds: neu });
  }

  rueckgaengig(): void {
    const stapel = this.stapel();
    const vorher = stapel.at(-1);
    if (!vorher) return;
    this.stapel.set(stapel.slice(0, -1));
    this.entwurf.set(vorher);
  }

  /** Speichert den Entwurf (neu: Anlage, sonst `If-Match`). `true` bei Erfolg. */
  async speichern(): Promise<boolean> {
    const entwurf = this.entwurf();
    if (!entwurf || this.speichertGerade()) return false;
    if (!this.speicherbar()) {
      this.speicherFehler.set(
        entwurf.titel.trim() === ''
          ? 'Bitte einen Namen (Fahrzeugtyp) eintragen.'
          : 'Die Beladung ist nicht speicherbar: Wagen überschneiden sich oder Grenzen werden verletzt.',
      );
      this.speicherZustand.set('fehler');
      return false;
    }
    this.speicherZustand.set('speichert');
    this.speicherFehler.set('');
    const zuSpeichern: Beladung = { ...entwurf, titel: entwurf.titel.trim() };
    try {
      const gespeichert = await this.storage.speichereBeladung(zuSpeichern, this.version());
      // Der Entwurf übernimmt den gespeicherten Stand (etwa den bereinigten Namen), die Rückgängig-Schritte bleiben.
      this.uebernehmen(gespeichert, true, true);
      this.beladungen.update((liste) => [
        ...liste.filter((b) => b.id !== gespeichert.id),
        gespeichert,
      ]);
      this.speicherZustand.set('ruhig');
      return true;
    } catch (ursache) {
      this.speicherFehler.set(fehlermeldung(ursache));
      this.speicherZustand.set(ursache instanceof BeladungKonfliktFehler ? 'konflikt' : 'fehler');
      return false;
    }
  }

  /** Löscht die gespeicherte Beladung (`If-Match`) und setzt den Editor zurück. `true` bei Erfolg. */
  async loeschen(): Promise<boolean> {
    const entwurf = this.entwurf();
    const version = this.version();
    if (!entwurf || version === null || this.speichertGerade()) return false;
    this.speicherZustand.set('speichert');
    this.speicherFehler.set('');
    try {
      await this.storage.loescheBeladung(entwurf.id, version);
      this.beladungen.update((liste) => liste.filter((b) => b.id !== entwurf.id));
      this.zuruecksetzen();
      return true;
    } catch (ursache) {
      this.speicherFehler.set(fehlermeldung(ursache));
      this.speicherZustand.set(ursache instanceof BeladungKonfliktFehler ? 'konflikt' : 'fehler');
      return false;
    }
  }

  /** Verwirft Entwurf und Rückgängig-Schritte, etwa beim Verlassen des Editors. */
  zuruecksetzen(): void {
    this.entwurf.set(null);
    this.basislinie.set(null);
    this.version.set(null);
    this.stapel.set([]);
    this.nichtGefunden.set(false);
    this.speicherZustand.set('ruhig');
    this.speicherFehler.set('');
  }

  private uebernehmen(
    gespeichert: GespeicherteBeladung,
    ersetzeEntwurf = true,
    stapelBehalten = false,
  ): void {
    const {
      version,
      wagen: _wagen,
      kisten: _kisten,
      geaendertAm: _am,
      geaendertVon: _von,
      ...stand
    } = gespeichert;
    void [_wagen, _kisten, _am, _von];
    this.version.set(version);
    this.basislinie.set(structuredClone(stand));
    if (ersetzeEntwurf) {
      this.entwurf.set(structuredClone(stand));
      if (!stapelBehalten) this.stapel.set([]);
    }
  }
}
