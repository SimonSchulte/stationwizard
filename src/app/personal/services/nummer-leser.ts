import type { Worker, WorkerParams } from 'tesseract.js';

/** Texterkennung und Sprachdaten liefert die Anwendung selbst aus (`angular.json`). */
const PFAD = '/texterkennung';
/** Zielbreite des Ausschnitts: genug für die kleine Schrift, klein genug für mehrere Bilder je Sekunde. */
const ZIELBREITE = 1000;
/** Der Ausschnitt für die Behörde ist breiter und zeigt mehr Zeilen. */
const ZIELBREITE_BEHOERDE = 1400;

/** Anteil des sichtbaren Kamerabilds, den der Rahmen auf der Seite umschließt. */
export const RAHMEN = { breite: 0.86, hoehe: 0.2 };

/**
 * Liest Text aus dem Rahmen des Kamerabilds. Bilder bleiben im Speicher dieses Geräts: es gibt
 * keinen Upload und keine Ablage.
 */
export class NummerLeser {
  /** Eigene Erkennung mit deutschen Sprachdaten (Umlaute), erst bei Bedarf geladen. */
  private behoerdeWorker: Promise<Worker> | null = null;

  private constructor(private readonly worker: Worker) {}

  static async starten(): Promise<NummerLeser> {
    return new NummerLeser(
      await erkennungStarten('eng', {
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789. ',
      }),
    );
  }

  /** Zeichnet den aufbereiteten Ausschnitt nach `flaeche` und liest ihn. */
  async lesen(video: HTMLVideoElement, flaeche: HTMLCanvasElement): Promise<string> {
    ausschnittZeichnen(video, flaeche, rahmenAusschnitt, ZIELBREITE);
    const { data } = await this.worker.recognize(flaeche);
    return data.text;
  }

  /** Liest die Zeilen von Feld 4a bis zur Nummer mit deutscher Schreibweise. */
  async behoerdeLesen(video: HTMLVideoElement, flaeche: HTMLCanvasElement): Promise<string> {
    this.behoerdeWorker ??= erkennungStarten('deu', {});
    const worker = await this.behoerdeWorker;
    ausschnittZeichnen(video, flaeche, behoerdeAusschnitt, ZIELBREITE_BEHOERDE);
    const { data } = await worker.recognize(flaeche);
    return data.text;
  }

  async beenden(): Promise<void> {
    await this.worker.terminate();
    await (await this.behoerdeWorker?.catch(() => null))?.terminate();
  }
}

async function erkennungStarten(
  sprache: 'eng' | 'deu',
  parameter: Partial<WorkerParams>,
): Promise<Worker> {
  // CommonJS-Paket: im gebauten Stand liegen die Funktionen nur unter `default`.
  const { createWorker, OEM, PSM } = (await import('tesseract.js')).default;
  const worker = await createWorker(sprache, OEM.LSTM_ONLY, {
    workerPath: `${PFAD}/worker.min.js`,
    corePath: PFAD,
    langPath: PFAD,
    workerBlobURL: false,
  });
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, ...parameter });
  return worker;
}

interface Masse {
  breite: number;
  hoehe: number;
}
type Ausschnitt = Masse & { x: number; y: number };

/** Sichtbarer Teil eines Videos mit `object-fit: cover`, darin mittig der Rahmen. */
export function rahmenAusschnitt(video: Masse, anzeige: Masse): Ausschnitt {
  const massstab = Math.max(anzeige.breite / video.breite, anzeige.hoehe / video.hoehe);
  const breite = (anzeige.breite * RAHMEN.breite) / massstab;
  const hoehe = (anzeige.hoehe * RAHMEN.hoehe) / massstab;
  return { x: (video.breite - breite) / 2, y: (video.hoehe - hoehe) / 2, breite, hoehe };
}

/**
 * Bereich für Feld 4c: ab der linken Kante des Rahmens (das Foto bleibt draußen) bis zum rechten
 * Bildrand und vom Rahmen aus nach oben, denn 4a, 4c und 4b stehen über der Nummer.
 */
export function behoerdeAusschnitt(video: Masse, anzeige: Masse): Ausschnitt {
  const rahmen = rahmenAusschnitt(video, anzeige);
  const sichtbareHoehe = rahmen.hoehe / RAHMEN.hoehe;
  const y = (video.hoehe - sichtbareHoehe) / 2 + sichtbareHoehe * 0.06;
  return {
    x: rahmen.x,
    y,
    breite: rahmen.breite * (1 + (1 - RAHMEN.breite) / 2 / RAHMEN.breite),
    hoehe: rahmen.y + rahmen.hoehe - y,
  };
}

function ausschnittZeichnen(
  video: HTMLVideoElement,
  flaeche: HTMLCanvasElement,
  bereich: (video: Masse, anzeige: Masse) => Ausschnitt,
  zielbreite: number,
): void {
  const a = bereich(
    { breite: video.videoWidth, hoehe: video.videoHeight },
    { breite: video.clientWidth, hoehe: video.clientHeight },
  );
  flaeche.width = zielbreite;
  flaeche.height = Math.round((zielbreite * a.hoehe) / a.breite);
  const stift = flaeche.getContext('2d', { willReadFrequently: true });
  if (!stift) throw new Error('Das Kamerabild kann auf diesem Gerät nicht verarbeitet werden.');
  stift.imageSmoothingQuality = 'high';
  stift.drawImage(video, a.x, a.y, a.breite, a.hoehe, 0, 0, flaeche.width, flaeche.height);
  const bild = stift.getImageData(0, 0, flaeche.width, flaeche.height);
  graustufenStrecken(bild.data);
  stift.putImageData(bild, 0, 0);
}

/** Graustufen mit gespreiztem Kontrast; die äußersten zwei Prozent (Spiegelungen) zählen nicht. */
export function graustufenStrecken(daten: Uint8ClampedArray): void {
  const haeufigkeit = new Array<number>(256).fill(0);
  for (let i = 0; i < daten.length; i += 4) {
    const grau = Math.round(0.299 * daten[i]! + 0.587 * daten[i + 1]! + 0.114 * daten[i + 2]!);
    daten[i] = daten[i + 1] = daten[i + 2] = grau;
    haeufigkeit[grau]! += 1;
  }
  const rand = (daten.length / 4) * 0.02;
  let dunkel = 0;
  for (let summe = haeufigkeit[0]!; summe <= rand && dunkel < 255; summe += haeufigkeit[dunkel]!) {
    dunkel += 1;
  }
  let hell = 255;
  for (let summe = haeufigkeit[255]!; summe <= rand && hell > 0; summe += haeufigkeit[hell]!) {
    hell -= 1;
  }
  if (hell - dunkel < 10) return;
  for (let i = 0; i < daten.length; i += 4) {
    daten[i] = daten[i + 1] = daten[i + 2] = ((daten[i]! - dunkel) * 255) / (hell - dunkel);
  }
}
