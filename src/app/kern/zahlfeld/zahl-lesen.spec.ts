import { describe, expect, it } from 'vitest';
import { leseDezimalzahl, leseGanzzahl, zahlAlsEingabe } from './zahl-lesen';

describe('leseGanzzahl', () => {
  it.each([
    ['84500', 84500],
    ['84.500', 84500],
    [' 1.234.567 ', 1234567],
    ['0', 0],
  ])('liest „%s“', (text, zahl) => expect(leseGanzzahl(text)).toBe(zahl));

  it.each(['', '-5', '84,5', '84.5', '8.45.00', 'abc'])('lehnt „%s“ ab', (text) =>
    expect(leseGanzzahl(text)).toBeNull(),
  );
});

describe('leseDezimalzahl', () => {
  it.each([
    ['7,5', 7.5],
    ['7.5', 7.5],
    ['0.125', 0.125],
    [',5', 0.5],
    ['1.234,5', 1234.5],
    ['12', 12],
  ])('liest „%s“', (text, zahl) => expect(leseDezimalzahl(text)).toBe(zahl));

  it.each(['', '-5', '7,', '1,2,3', '1.250', 'abc'])('lehnt „%s“ ab', (text) =>
    expect(leseDezimalzahl(text)).toBeNull(),
  );
});

describe('zahlAlsEingabe', () => {
  it('schreibt mit Dezimalkomma', () => {
    expect(zahlAlsEingabe(2.5)).toBe('2,5');
    expect(zahlAlsEingabe(3)).toBe('3');
    expect(zahlAlsEingabe(null)).toBe('');
  });
});
