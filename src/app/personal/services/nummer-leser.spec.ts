import { describe, expect, it } from 'vitest';
import { graustufenStrecken, rahmenAusschnitt } from './nummer-leser';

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
