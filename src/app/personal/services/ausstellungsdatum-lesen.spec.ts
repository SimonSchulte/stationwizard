import { describe, expect, it } from 'vitest';
import { ausstellungsdatumAusText, datumAbgleichen } from './ausstellungsdatum-lesen';

const HEUTE = '2026-12-31';

describe('ausstellungsdatumAusText', () => {
  it.each([
    ['4a. 15.06.20 4c. Stadt Bielefeld\n4b. 14.06.35\n5. B072RRE2I51', '2020-06-15'],
    ['3. 01.01.80 Bielefeld\n4a, 15,06.2020 4c. Stadt Bielefeld', '2020-06-15'],
    ['| 4a. 15. 06. 20\n4b. 14.06.35', '2020-06-15'],
    ['4a. 03.02.99 4c. Stadt Bielefeld', '1999-02-03'],
    // Kennung 4a verlesen: das Datum vor Feld 4c ist trotzdem das Ausstellungsdatum.
    ['43. 15.06.20 4c. Stadt Bielefeld', '2020-06-15'],
  ])('liest Feld 4a aus „%s“', (text, erwartet) => {
    expect(ausstellungsdatumAusText(text, HEUTE)).toBe(erwartet);
  });

  it.each([
    ['nur Geburts- und Ablaufdatum', '3. 01.01.99 Bielefeld\n4b. 14.06.25\n5. B072RRE2I51'],
    ['kein Kalendertag', '4a. 35.06.20 4c. Stadt Bielefeld'],
    ['liegt in der Zukunft', '4a. 14.06.2035 4c. Stadt Bielefeld'],
    ['älter als jede Karte mit Feld 4a', '4a. 14.06.35 4c. Stadt Bielefeld'],
    ['unvollständiges Jahr', '4a. 15.06.202 4c. Stadt Bielefeld'],
  ])('liefert nichts: %s', (_fall, text) => {
    expect(ausstellungsdatumAusText(text, HEUTE)).toBeNull();
  });
});

describe('datumAbgleichen', () => {
  it.each([
    ['2020-06-15', 'stimmt'],
    ['15.06.2020', 'stimmt'],
    ['2020-06-16', 'weicht-ab'],
    [null, 'ohne-vergleich'],
    ['unbekannt', 'ohne-vergleich'],
  ])('vergleicht mit dem HiOrg-Wert „%s“: %s', (hiorg, erwartet) => {
    expect(datumAbgleichen('2020-06-15', hiorg)).toBe(erwartet);
  });
});
