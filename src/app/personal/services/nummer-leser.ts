import type { Worker } from 'tesseract.js';

/** Texterkennung und Sprachdaten liefert die Anwendung selbst aus (`angular.json`). */
const PFAD = '/texterkennung';
/** Zielbreite des Ausschnitts: genug für die kleine Schrift, klein genug für mehrere Bilder je Sekunde. */
const ZIELBREITE = 1000;

/** Anteil des sichtbaren Kamerabilds, den der Rahmen auf der Seite umschließt. */
export const RAHMEN = { breite: 0.86, hoehe: 0.2 };

/**
 * Liest Text aus dem Rahmen des Kamerabilds. Bilder bleiben im Speicher dieses Geräts: es gibt
 * keinen Upload und keine Ablage.
 */
export class NummerLeser {
  private constructor(private readonly worker: Worker) {}

  static async starten(): Promise<NummerLeser> {
    // CommonJS-Paket: im gebauten Stand liegen die Funktionen nur unter `default`.
    const { createWorker, OEM, PSM } = (await import('tesseract.js')).default;
    const worker = await createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: `${PFAD}/worker.min.js`,
      corePath: PFAD,
      langPath: PFAD,
      workerBlobURL: false,
    });
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789. ',
    });
    return new NummerLeser(worker);
  }

  /** Zeichnet den aufbereiteten Ausschnitt nach `flaeche` und liest ihn. */
  async lesen(video: HTMLVideoElement, flaeche: HTMLCanvasElement): Promise<string> {
    ausschnittZeichnen(video, flaeche);
    const { data } = await this.worker.recognize(flaeche);
    return data.text;
  }

  async beenden(): Promise<void> {
    await this.worker.terminate();
  }
}

/** Sichtbarer Teil eines Videos mit `object-fit: cover`, darin mittig der Rahmen. */
export function rahmenAusschnitt(
  video: { breite: number; hoehe: number },
  anzeige: { breite: number; hoehe: number },
): { x: number; y: number; breite: number; hoehe: number } {
  const massstab = Math.max(anzeige.breite / video.breite, anzeige.hoehe / video.hoehe);
  const breite = (anzeige.breite * RAHMEN.breite) / massstab;
  const hoehe = (anzeige.hoehe * RAHMEN.hoehe) / massstab;
  return { x: (video.breite - breite) / 2, y: (video.hoehe - hoehe) / 2, breite, hoehe };
}

function ausschnittZeichnen(video: HTMLVideoElement, flaeche: HTMLCanvasElement): void {
  const a = rahmenAusschnitt(
    { breite: video.videoWidth, hoehe: video.videoHeight },
    { breite: video.clientWidth, hoehe: video.clientHeight },
  );
  flaeche.width = ZIELBREITE;
  flaeche.height = Math.round((ZIELBREITE * a.hoehe) / a.breite);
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
