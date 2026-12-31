import { describe, expect, it } from 'vitest';
import { behoerdeAusschnitt, graustufenStrecken, rahmenAusschnitt } from './nummer-leser';

describe('rahmenAusschnitt', () => {
  it('trifft im beschnittenen Videobild genau den angezeigten Rahmen', () => {
    // Querformat-Video in einer hochkanten Anzeige: links und rechts ist abgeschnitten.
    const a = rahmenAusschnitt({ breite: 1920, hoehe: 1080 }, { breite: 360, hoehe: 480 });
    expect(a.breite).toBeCloseTo(810 * 0.86);
    expect(a.hoehe).toBeCloseTo(1080 * 0.2);
    expect(a.x + a.breite / 2).toBeCloseTo(960);
    expect(a.y + a.hoehe / 2).toBeCloseTo(540);
  });
});

describe('behoerdeAusschnitt', () => {
  it('reicht vom Rahmen nach oben und bis zum sichtbaren rechten Rand', () => {
    const video = { breite: 1920, hoehe: 1080 };
    const anzeige = { breite: 360, hoehe: 480 };
    const rahmen = rahmenAusschnitt(video, anzeige);
    const a = behoerdeAusschnitt(video, anzeige);
    expect(a.x).toBeCloseTo(rahmen.x);
    expect(a.x + a.breite).toBeCloseTo(960 + 405);
    expect(a.y).toBeGreaterThanOrEqual(0);
    expect(a.y + a.hoehe).toBeCloseTo(rahmen.y + rahmen.hoehe);
  });
});

describe('graustufenStrecken', () => {
  const pixel = (werte: number[]) => new Uint8ClampedArray(werte.flatMap((w) => [w, w, w, 255]));

  it('spreizt einen schwachen Kontrast auf den vollen Bereich', () => {
    const daten = pixel([100, 120, 140]);
    graustufenStrecken(daten);
    expect([daten[0], daten[4], daten[8]]).toEqual([0, 128, 255]);
  });

  it('lässt eine gleichmäßige Fläche unverändert, statt Rauschen zu verstärken', () => {
    const daten = pixel([100, 102, 104]);
    graustufenStrecken(daten);
    expect([daten[0], daten[4], daten[8]]).toEqual([100, 102, 104]);
  });
});
