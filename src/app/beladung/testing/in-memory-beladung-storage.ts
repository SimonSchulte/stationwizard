import { Beladung, GespeicherteBeladung } from '../models/beladung.model';
import { zaehle } from '../services/beladung-bearbeiten';
import {
  BeladungFahrzeugVergebenFehler,
  BeladungKonfliktFehler,
  BeladungNameVergebenFehler,
  BeladungStorage,
} from '../storage/beladung-storage';

/** Speicher für Tests: bildet Version, eindeutigen Namen und eindeutiges Fahrzeug des Workers nach. */
export class InMemoryBeladungStorage implements BeladungStorage {
  readonly bezeichnung = 'Beladung (Arbeitsspeicher)';
  readonly zeilen = new Map<string, GespeicherteBeladung>();
  ladeAufrufe = 0;
  schreibAufrufe = 0;

  async ladeBeladungen(): Promise<GespeicherteBeladung[]> {
    this.ladeAufrufe++;
    return [...this.zeilen.values()].map((z) => structuredClone(z));
  }

  async speichereBeladung(
    beladung: Beladung,
    version: number | null,
  ): Promise<GespeicherteBeladung> {
    this.schreibAufrufe++;
    const bestehend = this.zeilen.get(beladung.id);
    if (version === null ? bestehend : !bestehend || bestehend.version !== version) {
      throw new BeladungKonfliktFehler();
    }
    const titel = beladung.titel.trim().toLowerCase();
    for (const zeile of this.zeilen.values()) {
      if (zeile.id !== beladung.id && zeile.titel.trim().toLowerCase() === titel) {
        throw new BeladungNameVergebenFehler();
      }
      if (
        zeile.id !== beladung.id &&
        zeile.fahrzeugIds.some((f) => beladung.fahrzeugIds.includes(f))
      ) {
        throw new BeladungFahrzeugVergebenFehler();
      }
    }
    const kennzahlen = zaehle(beladung.inhalt);
    const neu: GespeicherteBeladung = {
      ...structuredClone(beladung),
      version: (bestehend?.version ?? 0) + 1,
      wagen: kennzahlen.wagen,
      kisten: kennzahlen.kisten,
      geaendertAm: '2026-12-01T10:00:00.000Z',
      geaendertVon: 'test@example.test',
    };
    this.zeilen.set(beladung.id, neu);
    return structuredClone(neu);
  }

  async loescheBeladung(id: string, version: number): Promise<void> {
    this.schreibAufrufe++;
    const bestehend = this.zeilen.get(id);
    if (!bestehend || bestehend.version !== version) throw new BeladungKonfliktFehler();
    this.zeilen.delete(id);
  }
}
