import { Injectable, inject, signal } from '@angular/core';
import { heuteIso, jahrVon } from '../../kern/kalender/datum';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';
import type { HiorgEintrag } from '../models/hiorg-kalender.model';
import { leseHiorgAntwort } from './hiorg-kalender-parser';

export type HiorgZustand = 'ungeprueft' | 'geladen' | 'nicht-konfiguriert' | 'fehler';

/**
 * Anonymisierter Mitschnitt einer echten HiOrg-Server-Antwort für die manuelle
 * Sichtprüfung im Browser (z. B. Textumbruch/Ellipsen im Wochenraster). Liegt
 * unter `public/`, damit sie ganz ohne Worker-Konfiguration abrufbar ist; die
 * Route ist bewusst kein Teil der geschützten `/api/*`-Oberfläche.
 */
const TESTDATEN_PFAD = 'testdaten/hiorg-kalender-mock.json';

/**
 * Die HiOrg-Termine des Verbands, gelesen über den Worker.
 *
 * Der Feed ist eine reine Anzeige- und Abgleichquelle: er wird **nicht**
 * zwischengespeichert und nie in die Kalender-Datenbank geschrieben. Die Ebene ist
 * immer eingeblendet, sobald ein Rahmenplan offen ist – keine Ansichtsvorliebe.
 *
 * Ein Fehlschlag ist nie blockierend: der Jahresplan arbeitet ohne die Ebene
 * unverändert weiter, wie bei der Feiertags-Rückfallebene.
 */
@Injectable({ providedIn: 'root' })
export class HiorgKalenderService {
  private readonly worker = inject(WorkerClient);
  private laufend: Promise<void> | null = null;
  private geladenerMonat: string | null = null;

  readonly eintraege = signal<readonly HiorgEintrag[]>([]);
  readonly zustand = signal<HiorgZustand>('ungeprueft');
  readonly fehler = signal('');
  readonly verworfen = signal(0);
  readonly laedt = signal(false);

  /**
   * `monat` ist der im Jahresplan gerade angeschaute Monat als `JJJJ-MM`. Die
   * HiOrg-API kann pro Abruf nur vorwärts oder zurück schauen (siehe Worker);
   * ohne diesen Parameter bleibt es bei der im Secret konfigurierten Richtung.
   * Ein Wechsel des angeschauten Monats lädt automatisch neu, auch ohne
   * `erzwingen`.
   */
  async lade(optionen: { monat?: string; erzwingen?: boolean } = {}): Promise<void> {
    const { monat, erzwingen = false } = optionen;
    if (!erzwingen && this.zustand() === 'geladen' && this.geladenerMonat === (monat ?? null)) {
      return;
    }
    this.laufend ??= this.abrufen(monat).finally(() => {
      this.laufend = null;
    });
    return this.laufend;
  }

  /**
   * Lädt die anonymisierte Testantwort statt des echten Feeds – nur für die
   * manuelle Sichtprüfung im Browser, nicht für automatisierte Tests (dort
   * entstehen Testdaten laut Konvention direkt im Test).
   */
  async ladeTestdaten(): Promise<void> {
    this.laedt.set(true);
    try {
      const antwort = await fetch(TESTDATEN_PFAD);
      if (!antwort.ok) {
        throw new Error(`Testdaten nicht abrufbar (${antwort.status})`);
      }
      const rohdaten = (await antwort.json()) as { success?: boolean; data?: unknown };
      const huelle = { status: 'OK', eintraege: rohdaten.data };
      const { eintraege, verworfen } = leseHiorgAntwort(huelle);
      this.eintraege.set(eintraege);
      this.verworfen.set(verworfen);
      this.zustand.set('geladen');
      this.fehler.set('');
    } catch (ursache) {
      this.eintraege.set([]);
      this.verworfen.set(0);
      this.zustand.set('fehler');
      this.fehler.set(ursache instanceof Error ? ursache.message : String(ursache));
    } finally {
      this.laedt.set(false);
    }
  }

  /**
   * Lädt alle Einträge eines Kalenderjahres für die Jahresansicht „Alle Termine“. Der Feed schaut
   * pro Abruf nur von heute aus in eine Richtung: ein Abruf bis Dezember deckt Gegenwart und
   * Zukunft ab, einer bis Januar die Vergangenheit. Je nach Jahr genügt einer, im laufenden
   * Jahr sind es zwei. Die Ergebnisse werden über den Schlüssel zusammengeführt.
   */
  async ladeJahr(jahr: number, optionen: { erzwingen?: boolean } = {}): Promise<void> {
    const schluessel = `jahr:${jahr}`;
    if (this.laufend) {
      await this.laufend;
    }
    if (!optionen.erzwingen && this.zustand() === 'geladen' && this.geladenerMonat === schluessel) {
      return;
    }
    const laufendesJahr = jahrVon(heuteIso());
    const monate: string[] = [];
    if (jahr >= laufendesJahr) {
      monate.push(`${jahr}-12`);
    }
    if (jahr <= laufendesJahr) {
      monate.push(`${jahr}-01`);
    }
    this.laufend ??= this.ausfuehren(schluessel, async () => {
      const fenster = await Promise.all(monate.map((monat) => this.holeFenster(monat)));
      const nachSchluessel = new Map<string, HiorgEintrag>();
      for (const eintrag of fenster.flatMap((f) => f.eintraege)) {
        nachSchluessel.set(eintrag.schluessel, eintrag);
      }
      return {
        eintraege: [...nachSchluessel.values()],
        verworfen: fenster.reduce((summe, f) => summe + f.verworfen, 0),
      };
    }).finally(() => {
      this.laufend = null;
    });
    return this.laufend;
  }

  private abrufen(monat: string | undefined): Promise<void> {
    return this.ausfuehren(monat ?? null, () => this.holeFenster(monat));
  }

  private async holeFenster(monat: string | undefined) {
    const pfad = monat
      ? `/api/hiorg/kalender?monat=${encodeURIComponent(monat)}`
      : '/api/hiorg/kalender';
    return leseHiorgAntwort(await this.worker.json<unknown>(pfad));
  }

  private async ausfuehren(
    schluessel: string | null,
    hole: () => Promise<{ eintraege: readonly HiorgEintrag[]; verworfen: number }>,
  ): Promise<void> {
    this.laedt.set(true);
    try {
      const { eintraege, verworfen } = await hole();
      this.eintraege.set(eintraege);
      this.verworfen.set(verworfen);
      this.geladenerMonat = schluessel;
      this.zustand.set('geladen');
      this.fehler.set('');
    } catch (ursache) {
      this.eintraege.set([]);
      this.verworfen.set(0);
      if (ursache instanceof WorkerFehler && ursache.status === 503) {
        // Noch nicht eingerichtet ist kein Fehler des Nutzers – nur ein Hinweis.
        this.zustand.set('nicht-konfiguriert');
        this.fehler.set('');
      } else {
        this.zustand.set('fehler');
        this.fehler.set(ursache instanceof Error ? ursache.message : String(ursache));
      }
    } finally {
      this.laedt.set(false);
    }
  }
}
