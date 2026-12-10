import { Beladung, GespeicherteBeladung } from '../models/beladung.model';

/**
 * Persistenz der Beladungen. Die Fachschicht kennt nur dieses Interface; der Adapter gegen
 * `/api/einsatzplanung/beladungen` übersetzt Fehler in die Typen unten.
 */
export interface BeladungStorage {
  readonly bezeichnung: string;
  /** Alle Beladungen samt Inhalt und Fahrzeugzuordnung in einem Aufruf. */
  ladeBeladungen(): Promise<GespeicherteBeladung[]>;
  /** `version` ist die zuletzt bekannte Version; `null` bedeutet Neuanlage. */
  speichereBeladung(beladung: Beladung, version: number | null): Promise<GespeicherteBeladung>;
  loescheBeladung(id: string, version: number): Promise<void>;
}

/** Die Beladung wurde zwischenzeitlich geändert: der lokale Stand bleibt, neu laden löst es. */
export class BeladungKonfliktFehler extends Error {
  constructor() {
    super(
      'Die Beladung wurde zwischenzeitlich geändert. Der lokale Stand bleibt erhalten; bitte den aktuellen Stand laden und die Änderungen zusammenführen.',
    );
    this.name = 'BeladungKonfliktFehler';
  }
}

/** Ein Fahrzeugtyp heißt schon so (Vergleich ohne Groß-/Kleinschreibung und überzählige Leerzeichen). */
export class BeladungNameVergebenFehler extends Error {
  constructor() {
    super('Eine Beladung mit diesem Namen gibt es schon.');
    this.name = 'BeladungNameVergebenFehler';
  }
}

/** Ein Fahrzeug gehört schon zu einer anderen Beladung. */
export class BeladungFahrzeugVergebenFehler extends Error {
  constructor() {
    super('Ein Fahrzeug gehört schon zu einer anderen Beladung.');
    this.name = 'BeladungFahrzeugVergebenFehler';
  }
}
