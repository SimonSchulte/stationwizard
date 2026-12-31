import { describe, expect, it } from 'vitest';
import { behoerdeAusText } from './behoerde-lesen';

describe('behoerdeAusText', () => {
  it.each([
    ['4a. 15.06.20 4c. Stadt Bielefeld\n4b. 14.06.35\n5. B072RRE2I51', 'Stadt Bielefeld'],
    ['4a. 15.06.20 4e, Kreis Gütersloh |\n5. B072RRE2I51', 'Kreis Gütersloh'],
    ['4a. 15.06.20 4c. STADT BIELEFELD ; i\n5. X', 'STADT BIELEFELD'],
    ['4a. 15.06.20 4c. Landratsamt\n\nIb. 14.06.35 Musterhausen\n5. X', 'Landratsamt Musterhausen'],
  ])('liest Feld 4c aus „%s“', (text, erwartet) => {
    expect(behoerdeAusText(text, [])).toBe(erwartet);
  });

  it.each([
    ['ohne Feld 4c', '3. 01.01.80 Bielefeld\n5. B072RRE2I51'],
    ['nur Zeichensalat', '4a. 15.06.20 4c. il |- .\n5. B072RRE2I51'],
  ])('liefert nichts: %s', (_fall, text) => {
    expect(behoerdeAusText(text, [])).toBeNull();
  });

  it('übernimmt bei Lesefehlern die schon erfasste Schreibweise', () => {
    const text = '4a. 15.06.20 4c. Krcis Gutersloh';
    expect(behoerdeAusText(text, ['Stadt Bielefeld', 'Kreis Gütersloh'])).toBe('Kreis Gütersloh');
  });

  it('verwechselt ähnlich heißende Behörden nicht', () => {
    expect(behoerdeAusText('4c. Stadt Hemer', ['Stadt Herne'])).toBe('Stadt Hemer');
  });

  it('setzt keine kürzere oder längere andere Behörde ein', () => {
    expect(behoerdeAusText('4c. Stadt Bielefeld', ['Bielefeld'])).toBe('Stadt Bielefeld');
    expect(behoerdeAusText('4c. Bielefeld', ['Stadt Bielefeld'])).toBe('Bielefeld');
  });
});
