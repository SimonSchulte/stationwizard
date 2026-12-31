import { describe, expect, it } from 'vitest';
import { nummerAbgleichen } from './nummer-abgleich';

const EINTRAEGE = [
  { id: 'a', nummer: 'B072RRE2I51' },
  { id: 'b', nummer: 'J430A12KX71' },
  { id: 'c', nummer: 'J430A19MX71' },
];

describe('nummerAbgleichen', () => {
  it.each([
    ['Feldkennung und Leerzeichen', '5. B072 RRE2I51'],
    ['Nachbarzeilen', '4c. Stadt Bielefeld\n5. B072RRE2I51\n7.'],
    ['Kleinschreibung', 'b072rre2i51'],
  ])('findet die genaue Nummer trotz: %s', (_name, text) => {
    expect(nummerAbgleichen(text, EINTRAEGE)).toEqual({ art: 'treffer', id: 'a' });
  });

  it.each([
    ['ein fehlendes Zeichen', '5. B072RE2I51'],
    ['eine neue Ausfertigung', '5. B072RRE2I52'],
  ])('meldet nur einen Vorschlag bei: %s', (_name, text) => {
    expect(nummerAbgleichen(text, EINTRAEGE)).toEqual({ art: 'aehnlich', id: 'a' });
  });

  it('unterscheidet reine Verwechslungen von echten Abweichungen', () => {
    expect(nummerAbgleichen('5. 8O72RRE2151', EINTRAEGE)).toEqual({
      art: 'verwechselbar',
      id: 'a',
    });
    expect(nummerAbgleichen('5. 8O72RRE2157', EINTRAEGE)).toEqual({ art: 'aehnlich', id: 'a' });
  });

  it('entscheidet nicht zwischen fast gleichen Nummern', () => {
    expect(nummerAbgleichen('J430A1?X71', EINTRAEGE)).toEqual({
      art: 'mehrdeutig',
      ids: ['b', 'c'],
    });
    expect(nummerAbgleichen('J430A12KX71', EINTRAEGE)).toEqual({ art: 'treffer', id: 'b' });
  });

  it('meldet eine doppelt vergebene Nummer als mehrdeutig', () => {
    const doppelt = [...EINTRAEGE, { id: 'd', nummer: 'B072RRE2I51' }];
    expect(nummerAbgleichen('B072RRE2I51', doppelt)).toEqual({
      art: 'mehrdeutig',
      ids: ['a', 'd'],
    });
  });

  it.each(['', 'FÜHRERSCHEIN BUNDESREPUBLIK DEUTSCHLAND', '5. X999YYY8Z77', 'B072'])(
    'findet nichts in „%s“',
    (text) => expect(nummerAbgleichen(text, EINTRAEGE)).toEqual({ art: 'keiner' }),
  );

  it('ignoriert zu kurze oder leere Einträge', () => {
    expect(nummerAbgleichen('B072RRE2I51', [{ id: 'x', nummer: 'B07' }])).toEqual({
      art: 'keiner',
    });
  });
});
