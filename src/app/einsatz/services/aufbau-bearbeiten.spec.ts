import { describe, expect, it } from 'vitest';
import {
  testAufbauInhalt,
  testArtikelStamm,
  testEinheit,
  testId,
  testKiste,
  testLager,
} from '../testing/aufbau-testdaten';
import {
  alleEinheiten,
  artikelHinzufuegen,
  eintragAendern,
  eintragEntfernen,
  einheitAendern,
  einheitEntfernen,
  einheitHinzufuegen,
  findeEinheit,
  freieKisteHinzufuegen,
  freiePositionVerknuepfen,
  freienArtikelVerknuepfen,
  freienArtikelHinzufuegen,
  kisteAbgleichen,
  kisteMitStammdatenVerknuepfen,
  eintragInKisteLegen,
  eintragVerschieben,
  einheitenZiele,
  kistenZiele,
  verschiebeImBaum,
  type BaumOrt,
  kisteHinzufuegen,
  kistePositionAendern,
  kistePositionEntfernen,
  kistePositionHinzufuegen,
  mitNeuenIds,
  naechsteFarbe,
  zaehleAufbauInhalt,
} from './aufbau-bearbeiten';
import type { AufbauEinheit, AufbauKistenEintrag } from '../models/aufbau.model';
import { kisteWeichtAb, pruefeAufbau } from './aufbau-abgleich';
import { istAufbauInhalt } from './aufbau-pruefung';

const lager = testLager(1, 'Halle A', 1);
const wasser = testArtikelStamm(11, 'Trinkwasser', 'Liter', lager.id);
const kiste = testKiste(21, 'Verbandkiste', lager.id, wasser.id);

describe('Aufbau bearbeiten', () => {
  it('fügt Einheiten mit der nächsten freien Farbe hinzu und ordnet einen Wagen dem Fahrzeug zu', () => {
    let inhalt = testAufbauInhalt([]);
    const f = einheitHinzufuegen(inhalt, 'fahrzeug', 'GW-San 1');
    inhalt = f.inhalt;
    const w = einheitHinzufuegen(inhalt, 'wagen', 'Rollwagen', f.id);
    inhalt = w.inhalt;
    const z = einheitHinzufuegen(inhalt, 'wagen', '  ');
    inhalt = z.inhalt;
    expect(inhalt.einheiten.map((e) => [e.name, e.farbe])).toEqual([
      ['GW-San 1', 'abschnitt-1'],
      ['Wagen', 'abschnitt-2'],
    ]);
    expect(alleEinheiten(inhalt).map((e) => e.name)).toEqual(['GW-San 1', 'Rollwagen', 'Wagen']);
    expect(findeEinheit(inhalt, w.id)?.name).toBe('Rollwagen');
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('wählt reihum eine Farbe, wenn alle acht belegt sind', () => {
    const acht = testAufbauInhalt(
      Array.from({ length: 8 }, (_, i) => testEinheit({ farbe: `abschnitt-${i + 1}` as never })),
    );
    expect(naechsteFarbe(acht)).toBe('abschnitt-1');
  });

  it('kopiert eine Kiste als Momentaufnahme und begrenzt die Anzahl', () => {
    const e = testEinheit();
    let inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, kiste, 500);
    const eintrag = inhalt.einheiten[0]!.inhalt[0]!;
    expect(eintrag).toMatchObject({
      art: 'kiste',
      kisteId: kiste.id,
      name: 'Verbandkiste',
      anzahl: 99,
    });
    // Änderung an den Stammdaten wirkt nicht zurück (eigene Kopie des Inhalts).
    kiste.inhalt[0]!.menge = 99;
    expect((eintrag as { inhalt: { menge: number }[] }).inhalt[0]!.menge).toBe(3);
    kiste.inhalt[0]!.menge = 3;
    inhalt = eintragAendern(inhalt, e.id, eintrag.id, { anzahl: 2 });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ anzahl: 2 });
  });

  it('fügt Artikel mit Heimatlager hinzu, ändert und entfernt Einträge', () => {
    const e = testEinheit();
    let inhalt = artikelHinzufuegen(testAufbauInhalt([e]), e.id, wasser, 85, '80–90');
    const eintrag = inhalt.einheiten[0]!.inhalt[0]!;
    expect(eintrag).toMatchObject({ art: 'artikel', lagerId: lager.id, menge: 85 });
    inhalt = eintragAendern(inhalt, e.id, eintrag.id, {
      menge: 90,
      lagerId: null,
      phase: 'vorher',
    });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({
      menge: 90,
      lagerId: null,
      phase: 'vorher',
    });
    inhalt = eintragEntfernen(inhalt, e.id, eintrag.id);
    expect(inhalt.einheiten[0]!.inhalt).toEqual([]);
  });

  it('legt freie Artikel und freie Kisten ohne Stammdaten an', () => {
    const e = testEinheit();
    let inhalt = freienArtikelHinzufuegen(
      testAufbauInhalt([e]),
      e.id,
      '  Absperr  band ',
      'Rollen',
      4,
    );
    inhalt = freieKisteHinzufuegen(inhalt, e.id, 'Werkzeugkiste', 2);
    const [frei, leereKiste] = inhalt.einheiten[0]!.inhalt;
    expect(frei).toMatchObject({ art: 'frei', name: 'Absperr band', einheit: 'Rollen', menge: 4 });
    expect(leereKiste).toMatchObject({ art: 'kiste', kisteId: null, anzahl: 2, inhalt: [] });
    expect(frei).toMatchObject({ lagerId: null });
    inhalt = eintragAendern(inhalt, e.id, frei!.id, { menge: 6, lagerId: lager.id });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ menge: 6, lagerId: lager.id });
    inhalt = eintragAendern(inhalt, e.id, leereKiste!.id, { lagerId: lager.id });
    expect(inhalt.einheiten[0]!.inhalt[1]).toMatchObject({ lagerId: lager.id });
    expect(istAufbauInhalt(inhalt)).toBe(true);
    expect(zaehleAufbauInhalt(inhalt)).toMatchObject({ kisten: 2, positionen: 1 });
  });

  it('verknüpft eine freie Kiste mit einer Stammdaten-Kiste und ersetzt auf Wunsch den Inhalt', () => {
    const e = testEinheit();
    let inhalt = freieKisteHinzufuegen(testAufbauInhalt([e]), e.id, 'Werkzeug', 1);
    const eintragId = inhalt.einheiten[0]!.inhalt[0]!.id;
    const ziel = '00000000-0000-4000-8000-0000000000cc';
    inhalt = kisteMitStammdatenVerknuepfen(inhalt, e.id, eintragId, ziel);
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ kisteId: ziel, inhalt: [] });
    inhalt = kisteMitStammdatenVerknuepfen(inhalt, e.id, eintragId, ziel, [
      { artikelId: wasser.id, menge: 2, bemerkung: '' },
    ]);
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({
      inhalt: [{ artikelId: wasser.id, menge: 2 }],
    });
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('verschiebt Artikel und Kisten zwischen Fahrzeug und Wagen, nicht aber Wagen', () => {
    const a = testEinheit();
    const b = testEinheit();
    let inhalt = testAufbauInhalt([a, b]);
    inhalt = freienArtikelHinzufuegen(inhalt, a.id, 'Leiter', 'Stück', 1);
    inhalt = freieKisteHinzufuegen(inhalt, a.id, 'Werkzeug', 1);
    const [artikel, kiste] = inhalt.einheiten[0]!.inhalt;
    expect(einheitenZiele(inhalt).map((z) => z.einheitId)).toEqual([a.id, b.id]);

    inhalt = eintragVerschieben(inhalt, a.id, artikel!.id, b.id);
    inhalt = eintragVerschieben(inhalt, a.id, kiste!.id, b.id);
    expect(inhalt.einheiten[0]!.inhalt).toEqual([]);
    expect(inhalt.einheiten[1]!.inhalt.map((x) => x.id)).toEqual([artikel!.id, kiste!.id]);
    expect(istAufbauInhalt(inhalt)).toBe(true);

    // dasselbe Ziel und ein unbekanntes Ziel ändern nichts
    expect(eintragVerschieben(inhalt, b.id, artikel!.id, b.id)).toBe(inhalt);
    expect(eintragVerschieben(inhalt, b.id, artikel!.id, testId(999))).toBe(inhalt);
  });

  it('übernimmt eine leere Stammdaten-Kiste als Standard-Kiste und hebt das beim Abgleich mit Inhalt auf', () => {
    const e = testEinheit();
    const leer = { ...testKiste(500, 'Marketing', lager.id, wasser.id), inhalt: [] };
    let inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, leer);
    const eintrag = inhalt.einheiten[0]!.inhalt[0]! as AufbauKistenEintrag;
    expect(eintrag).toMatchObject({ kisteId: leer.id, standardInhalt: true, inhalt: [] });
    expect(pruefeAufbau(inhalt, { lager: [lager], artikel: [wasser], kisten: [leer] })).toEqual(
      expect.not.arrayContaining([expect.objectContaining({ art: 'kiste-ohne-inhalt' })]),
    );
    const gefuellt = testKiste(500, 'Marketing', lager.id, wasser.id);
    inhalt = kisteAbgleichen(inhalt, e.id, eintrag.id, gefuellt);
    const danach = inhalt.einheiten[0]!.inhalt[0]! as AufbauKistenEintrag;
    expect(danach.inhalt).toHaveLength(1);
    expect('standardInhalt' in danach).toBe(false);
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('befüllt eine freie Kiste mit freien und Katalog-Positionen', () => {
    const e = testEinheit();
    let inhalt = freieKisteHinzufuegen(testAufbauInhalt([e]), e.id, 'Werkzeug', 1);
    const kisteId = inhalt.einheiten[0]!.inhalt[0]!.id;
    const frei = { artikelId: null, name: 'Hammer', einheit: 'Stück', menge: 1, bemerkung: '' };
    inhalt = kistePositionHinzufuegen(inhalt, e.id, kisteId, frei);
    inhalt = kistePositionHinzufuegen(inhalt, e.id, kisteId, {
      artikelId: wasser.id,
      menge: 2,
      bemerkung: '',
    });
    inhalt = kistePositionHinzufuegen(inhalt, e.id, kisteId, {
      artikelId: wasser.id,
      menge: 3,
      bemerkung: '',
    });
    inhalt = kistePositionAendern(inhalt, e.id, kisteId, 0, { menge: 4 });
    const k = inhalt.einheiten[0]!.inhalt[0] as { inhalt: unknown[] };
    expect(k.inhalt).toEqual([
      { ...frei, menge: 4 },
      { artikelId: wasser.id, menge: 5, bemerkung: '' },
    ]);
    expect(istAufbauInhalt(inhalt)).toBe(true);
    inhalt = kistePositionEntfernen(inhalt, e.id, kisteId, 0);
    expect((inhalt.einheiten[0]!.inhalt[0] as { inhalt: unknown[] }).inhalt).toHaveLength(1);
  });

  it('legt einen freien Artikel mit Quelllager an und behält es bei der Katalogübernahme', () => {
    const e = testEinheit();
    const medizin = testLager(2, 'Medizinlager', 2);
    let inhalt = freienArtikelHinzufuegen(
      testAufbauInhalt([e]),
      e.id,
      'Wasser',
      'Liter',
      7,
      medizin.id,
    );
    const id = inhalt.einheiten[0]!.inhalt[0]!.id;
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ art: 'frei', lagerId: medizin.id });
    inhalt = freienArtikelVerknuepfen(inhalt, e.id, id, { ...wasser, lagerId: lager.id });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ art: 'artikel', lagerId: medizin.id });
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('verknüpft einen freien Artikel mit dem Katalog und behält Id, Menge und Phase', () => {
    const e = testEinheit();
    let inhalt = freienArtikelHinzufuegen(testAufbauInhalt([e]), e.id, 'Wasser', 'Liter', 7);
    const id = inhalt.einheiten[0]!.inhalt[0]!.id;
    inhalt = eintragAendern(inhalt, e.id, id, { phase: 'vorher', bemerkung: 'kalt' });
    inhalt = freienArtikelVerknuepfen(inhalt, e.id, id, wasser);
    expect(inhalt.einheiten[0]!.inhalt[0]).toEqual({
      art: 'artikel',
      id,
      artikelId: wasser.id,
      menge: 7,
      bemerkung: 'kalt',
      lagerId: lager.id,
      phase: 'vorher',
    });
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('verknüpft eine freie Kistenposition; ein schon enthaltener Artikel addiert die Menge', () => {
    const e = testEinheit();
    let inhalt = freieKisteHinzufuegen(testAufbauInhalt([e]), e.id, 'Getränke', 1);
    const kisteId = inhalt.einheiten[0]!.inhalt[0]!.id;
    const frei = { artikelId: null, name: 'Wasser', einheit: 'Liter', menge: 2, bemerkung: '' };
    inhalt = kistePositionHinzufuegen(inhalt, e.id, kisteId, { ...frei });
    inhalt = freiePositionVerknuepfen(inhalt, e.id, kisteId, 0, wasser);
    const positionen = (inhalt.einheiten[0]!.inhalt[0] as { inhalt: unknown[] }).inhalt;
    expect(positionen).toEqual([{ artikelId: wasser.id, menge: 2, bemerkung: '' }]);
    inhalt = kistePositionHinzufuegen(inhalt, e.id, kisteId, { ...frei, menge: 3 });
    inhalt = freiePositionVerknuepfen(inhalt, e.id, kisteId, 1, wasser);
    expect((inhalt.einheiten[0]!.inhalt[0] as { inhalt: unknown[] }).inhalt).toEqual([
      { artikelId: wasser.id, menge: 5, bemerkung: '' },
    ]);
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('benennt eine Kiste im Aufbau um, ohne Inhalt und Verweis zu ändern; leere Namen gelten nicht', () => {
    const e = testEinheit();
    let inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, kiste, 2);
    const id = inhalt.einheiten[0]!.inhalt[0]!.id;
    inhalt = eintragAendern(inhalt, e.id, id, { name: '  Verband   groß ' });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({
      name: 'Verband groß',
      kisteId: kiste.id,
      anzahl: 2,
    });
    inhalt = eintragAendern(inhalt, e.id, id, { name: '   ' });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ name: 'Verband groß' });
    expect(istAufbauInhalt(inhalt)).toBe(true);
  });

  it('gleicht eine Kiste mit den Stammdaten ab', () => {
    const e = testEinheit();
    let inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, kiste);
    const id = inhalt.einheiten[0]!.inhalt[0]!.id;
    const neu = { ...kiste, name: 'Verbandkiste groß', inhalt: [] };
    inhalt = kisteAbgleichen(inhalt, e.id, id, neu);
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ name: 'Verbandkiste groß', inhalt: [] });
  });

  it('ändert und entfernt Einheiten, auch Wagen im Fahrzeug, und entfernt das Foto', () => {
    const f = einheitHinzufuegen(testAufbauInhalt([]), 'fahrzeug', 'GW');
    const w = einheitHinzufuegen(f.inhalt, 'wagen', 'Rollwagen', f.id);
    let inhalt = einheitAendern(w.inhalt, w.id, {
      name: 'Wagen 2',
      foto: 'data:image/jpeg;base64,AAAA',
    });
    expect(findeEinheit(inhalt, w.id)).toMatchObject({
      name: 'Wagen 2',
      foto: 'data:image/jpeg;base64,AAAA',
    });
    inhalt = einheitAendern(inhalt, w.id, { foto: undefined });
    expect('foto' in findeEinheit(inhalt, w.id)!).toBe(false);
    inhalt = einheitEntfernen(inhalt, w.id);
    expect(alleEinheiten(inhalt).map((e) => e.name)).toEqual(['GW']);
    expect(einheitEntfernen(inhalt, f.id).einheiten).toEqual([]);
  });

  it('zählt wie der Worker', () => {
    const f = einheitHinzufuegen(testAufbauInhalt([]), 'fahrzeug', 'GW');
    const w = einheitHinzufuegen(f.inhalt, 'wagen', 'Rollwagen', f.id);
    let inhalt = kisteHinzufuegen(w.inhalt, w.id, kiste, 2);
    inhalt = artikelHinzufuegen(inhalt, f.id, wasser);
    expect(zaehleAufbauInhalt(inhalt)).toEqual({ einheiten: 2, kisten: 2, positionen: 2 });
  });

  it('kopiert mit durchweg neuen Ids', () => {
    const e = testEinheit();
    let inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, kiste);
    inhalt = artikelHinzufuegen(inhalt, e.id, wasser);
    const kopie = mitNeuenIds(inhalt);
    const ids = (i: typeof inhalt) =>
      alleEinheiten(i).flatMap((x) => [x.id, ...x.inhalt.map((y) => y.id)]);
    expect(ids(kopie)).toHaveLength(3);
    expect(ids(kopie).filter((id) => ids(inhalt).includes(id))).toEqual([]);
    expect(kopie.einheiten[0]!.inhalt[0]).toMatchObject({ art: 'kiste', kisteId: kiste.id });
    expect(istAufbauInhalt(kopie)).toBe(true);
    expect(testId(1)).toBe(lager.id);
  });
});

describe('Eintrag in eine Kiste legen', () => {
  function aufbauMitKiste() {
    const fahrzeug = testEinheit({ name: 'Ohne Ziel' });
    const wagen = testEinheit({ name: 'Gitterwagen', typ: 'wagen' });
    let inhalt = testAufbauInhalt([fahrzeug, wagen]);
    inhalt = freieKisteHinzufuegen(inhalt, wagen.id, 'Hockerkocher', 1);
    inhalt = freienArtikelHinzufuegen(inhalt, fahrzeug.id, 'Hockerkoche', '', 2);
    inhalt = artikelHinzufuegen(inhalt, fahrzeug.id, testArtikelStamm(950, 'Spray', 'Stück'), 1);
    const kiste = inhalt.einheiten[1]!.inhalt[0]!;
    return { inhalt, fahrzeug, wagen, kiste, ziel: { einheitId: wagen.id, eintragId: kiste.id } };
  }

  it('listet alle Kisten des Aufbaus als Ziele, auch in Wagen', () => {
    const { inhalt, ziel } = aufbauMitKiste();
    expect(kistenZiele(inhalt)).toEqual([{ ...ziel, bezeichnung: 'Gitterwagen › Hockerkocher' }]);
  });

  it('legt freie Artikel und Katalogartikel als Positionen in die Kiste und nimmt sie aus der Einheit', () => {
    const { inhalt, fahrzeug, ziel } = aufbauMitKiste();
    const [frei, katalog] = inhalt.einheiten[0]!.inhalt;
    let neu = eintragInKisteLegen(inhalt, fahrzeug.id, frei!.id, ziel);
    neu = eintragInKisteLegen(neu, fahrzeug.id, katalog!.id, ziel);
    expect(neu.einheiten[0]!.inhalt).toEqual([]);
    const kiste = neu.einheiten[1]!.inhalt[0] as AufbauKistenEintrag;
    expect(kiste.inhalt).toEqual([
      { artikelId: null, name: 'Hockerkoche', einheit: '', menge: 2, bemerkung: '' },
      { artikelId: testId(950), menge: 1, bemerkung: '' },
    ]);
    expect(istAufbauInhalt(neu)).toBe(true);
  });

  it('zählt einen Katalogartikel hoch, der schon in der Kiste steckt, und hebt die Standard-Kiste auf', () => {
    const { inhalt, fahrzeug, wagen, kiste, ziel } = aufbauMitKiste();
    let neu = eintragAendern(inhalt, wagen.id, kiste.id, { standardInhalt: true });
    const katalog = neu.einheiten[0]!.inhalt[1]!;
    neu = eintragInKisteLegen(neu, fahrzeug.id, katalog.id, ziel);
    neu = artikelHinzufuegen(neu, fahrzeug.id, testArtikelStamm(950, 'Spray', 'Stück'), 3);
    const zweiter = neu.einheiten[0]!.inhalt.at(-1)!;
    neu = eintragInKisteLegen(neu, fahrzeug.id, zweiter.id, ziel);
    const ergebnis = neu.einheiten[1]!.inhalt[0] as AufbauKistenEintrag;
    expect(ergebnis.inhalt).toContainEqual({ artikelId: testId(950), menge: 4, bemerkung: '' });
    expect(ergebnis.standardInhalt).toBeUndefined();
  });

  it('ändert nichts bei unbekanntem Ziel, falschem Eintrag oder voller Kiste', () => {
    const { inhalt, fahrzeug, wagen, kiste, ziel } = aufbauMitKiste();
    const frei = inhalt.einheiten[0]!.inhalt[0]!;
    expect(eintragInKisteLegen(inhalt, fahrzeug.id, frei.id, { ...ziel, eintragId: 'x' })).toBe(
      inhalt,
    );
    expect(eintragInKisteLegen(inhalt, fahrzeug.id, kiste.id, ziel)).toBe(inhalt);
    let voll = inhalt;
    for (let i = 0; i < 100; i++) {
      voll = kistePositionHinzufuegen(voll, wagen.id, kiste.id, {
        artikelId: null,
        name: `Teil ${i}`,
        einheit: '',
        menge: 1,
        bemerkung: '',
      });
    }
    expect(eintragInKisteLegen(voll, fahrzeug.id, frei.id, ziel)).toBe(voll);
  });

  it('benennt einen freien Artikel um, ein leerer Name bleibt wirkungslos', () => {
    const { inhalt, fahrzeug } = aufbauMitKiste();
    const frei = inhalt.einheiten[0]!.inhalt[0]!;
    const neu = eintragAendern(inhalt, fahrzeug.id, frei.id, { name: ' Hockerkocher  ' });
    expect(neu.einheiten[0]!.inhalt[0]).toMatchObject({ name: 'Hockerkocher' });
    expect(
      eintragAendern(neu, fahrzeug.id, frei.id, { name: ' ' }).einheiten[0]!.inhalt[0],
    ).toMatchObject({
      name: 'Hockerkocher',
    });
  });
});

describe('Platz im Lager', () => {
  const lager = testId(900);
  const platz = testId(901);
  const andererPlatz = testId(902);
  const stammArtikel = { ...testArtikelStamm(910, 'Hammer', 'Stück', lager), platzId: platz };
  const stammKiste = {
    ...testKiste(920, 'Werkzeugkiste', lager, stammArtikel.id),
    platzId: platz,
  };

  it('übernimmt den Platz von Artikel und Kiste und lässt ihn beim Lagerwechsel fallen', () => {
    const e = testEinheit({ name: 'GW' });
    let inhalt = artikelHinzufuegen(testAufbauInhalt([e]), e.id, stammArtikel, 2);
    inhalt = kisteHinzufuegen(inhalt, e.id, stammKiste);
    const [artikel, kiste] = inhalt.einheiten[0]!.inhalt;
    expect(artikel).toMatchObject({ lagerId: lager, platzId: platz });
    expect(kiste).toMatchObject({ lagerId: lager, platzId: platz });

    // Anderer Platz im selben Lager bleibt, ein anderes Lager entfernt den Platz.
    inhalt = eintragAendern(inhalt, e.id, artikel!.id, { platzId: andererPlatz });
    expect(inhalt.einheiten[0]!.inhalt[0]).toMatchObject({ platzId: andererPlatz });
    inhalt = eintragAendern(inhalt, e.id, artikel!.id, { lagerId: testId(903) });
    expect(inhalt.einheiten[0]!.inhalt[0]).not.toHaveProperty('platzId');
    inhalt = eintragAendern(inhalt, e.id, kiste!.id, { lagerId: null });
    expect(inhalt.einheiten[0]!.inhalt[1]).not.toHaveProperty('platzId');
    // Ohne Lager gibt es keinen Platz, auch wenn einer verlangt wird.
    inhalt = eintragAendern(inhalt, e.id, kiste!.id, { platzId: platz });
    expect(inhalt.einheiten[0]!.inhalt[1]).not.toHaveProperty('platzId');
  });

  it('meldet einen abweichenden Platz der Kiste und gleicht ihn mit den Stammdaten ab', () => {
    const e = testEinheit({ name: 'GW' });
    let inhalt = kisteHinzufuegen(testAufbauInhalt([e]), e.id, stammKiste);
    const eintrag = inhalt.einheiten[0]!.inhalt[0]!;
    inhalt = eintragAendern(inhalt, e.id, eintrag.id, { platzId: andererPlatz });
    const geaendert = inhalt.einheiten[0]!.inhalt[0] as AufbauKistenEintrag;
    expect(kisteWeichtAb(geaendert, stammKiste)).toBe(true);
    inhalt = kisteAbgleichen(inhalt, e.id, eintrag.id, stammKiste);
    const abgeglichen = inhalt.einheiten[0]!.inhalt[0] as AufbauKistenEintrag;
    expect(abgeglichen.platzId).toBe(platz);
    expect(kisteWeichtAb(abgeglichen, stammKiste)).toBe(false);
  });
});

describe('verschiebeImBaum', () => {
  const kisteEintrag = (name: string) => ({
    art: 'kiste' as const,
    id: crypto.randomUUID(),
    kisteId: null,
    name,
    lagerId: null,
    anzahl: 1,
    inhalt: [],
    phase: null,
  });
  const ort = (
    art: BaumOrt['art'],
    id: string,
    einheitId: string,
    wurzelId: string,
    tiefe: BaumOrt['tiefe'],
  ): BaumOrt => ({
    art,
    id,
    einheitId,
    wurzelId,
    tiefe,
  });

  function aufbau() {
    const k1 = kisteEintrag('K1');
    const k2 = kisteEintrag('K2');
    const kw = kisteEintrag('KW');
    const wagen1 = testEinheit({ name: 'Wagen 1', inhalt: [kw] });
    const wagen2 = testEinheit({ name: 'Wagen 2' });
    const f1 = testEinheit({
      typ: 'fahrzeug',
      name: 'F1',
      inhalt: [k1, k2, { art: 'wagen', id: crypto.randomUUID(), einheit: wagen1 }],
    });
    const f2 = testEinheit({
      typ: 'fahrzeug',
      name: 'F2',
      inhalt: [{ art: 'wagen', id: crypto.randomUUID(), einheit: wagen2 }],
    });
    const frei = testEinheit({ name: 'Frei' });
    return { inhalt: testAufbauInhalt([f1, f2, frei]), k1, k2, kw, wagen1, wagen2, f1, f2, frei };
  }
  const namen = (e: AufbauEinheit) =>
    e.inhalt.map((x) => (x.art === 'wagen' ? `W:${x.einheit.name}` : 'name' in x ? x.name : '?'));

  it('verschiebt eine Kiste in einen Wagen und hinter eine andere Kiste', () => {
    const a = aufbau();
    // k1 in Wagen 2 (Anker: Zeile Wagen 2, also an den Anfang des Wagens)
    let neu = verschiebeImBaum(
      a.inhalt,
      ort('kiste', a.k1.id, a.f1.id, a.f1.id, 1),
      ort('einheit', a.wagen2.id, a.wagen2.id, a.f2.id, 1),
    );
    expect(namen(neu.einheiten[0]!)).toEqual(['K2', 'W:Wagen 1']);
    expect(namen(alleEinheiten(neu).find((e) => e.id === a.wagen2.id)!)).toEqual(['K1']);
    // k2 hinter die Kiste im Wagen 1 (Anker: Kiste KW)
    neu = verschiebeImBaum(
      a.inhalt,
      ort('kiste', a.k2.id, a.f1.id, a.f1.id, 1),
      ort('kiste', a.kw.id, a.wagen1.id, a.f1.id, 2),
    );
    expect(namen(alleEinheiten(neu).find((e) => e.id === a.wagen1.id)!)).toEqual(['KW', 'K2']);
    expect(istAufbauInhalt(neu)).toBe(true);
  });

  it('ändert die Reihenfolge oberster Einheiten und nimmt den Inhalt mit', () => {
    const a = aufbau();
    const neu = verschiebeImBaum(
      a.inhalt,
      ort('einheit', a.frei.id, a.frei.id, a.frei.id, 0),
      ort('einheit', a.f1.id, a.f1.id, a.f1.id, 0),
    );
    expect(neu.einheiten.map((e) => e.name)).toEqual(['F1', 'Frei', 'F2']);
    const nachVorn = verschiebeImBaum(a.inhalt, ort('einheit', a.f2.id, a.f2.id, a.f2.id, 0), null);
    expect(nachVorn.einheiten.map((e) => e.name)).toEqual(['F2', 'F1', 'Frei']);
    expect(namen(nachVorn.einheiten[0]!)).toEqual(['W:Wagen 2']);
    // Ablegen hinter einer eigenen Kiste ändert nichts.
    expect(
      verschiebeImBaum(
        a.inhalt,
        ort('einheit', a.f1.id, a.f1.id, a.f1.id, 0),
        ort('kiste', a.k1.id, a.f1.id, a.f1.id, 1),
      ),
    ).toBe(a.inhalt);
  });

  it('setzt einen Wagen in ein anderes Fahrzeug, aber nie in einen freien Wagen', () => {
    const a = aufbau();
    const neu = verschiebeImBaum(
      a.inhalt,
      ort('einheit', a.wagen1.id, a.f1.id, a.f1.id, 1),
      ort('einheit', a.f2.id, a.f2.id, a.f2.id, 0),
    );
    expect(namen(neu.einheiten[0]!)).toEqual(['K1', 'K2']);
    expect(namen(neu.einheiten[1]!)).toEqual(['W:Wagen 1', 'W:Wagen 2']);
    expect(
      verschiebeImBaum(
        a.inhalt,
        ort('einheit', a.wagen1.id, a.f1.id, a.f1.id, 1),
        ort('einheit', a.frei.id, a.frei.id, a.frei.id, 0),
      ),
    ).toBe(a.inhalt);
    expect(istAufbauInhalt(neu)).toBe(true);
  });

  it('stellt einen freien Wagen samt Inhalt in ein Fahrzeug und holt einen Wagen wieder heraus', () => {
    const kw = kisteEintrag('KF');
    const frei = testEinheit({ name: 'Freier Wagen', inhalt: [kw] });
    const a = aufbau();
    const mitFrei = { ...a.inhalt, einheiten: [...a.inhalt.einheiten, frei] };
    const nachF2 = ort('einheit', a.f2.id, a.f2.id, a.f2.id, 0);
    const eingerueckt = verschiebeImBaum(
      mitFrei,
      ort('einheit', frei.id, frei.id, frei.id, 0),
      nachF2,
      'tiefer',
    );
    expect(eingerueckt.einheiten.map((e) => e.name)).toEqual(['F1', 'F2', 'Frei']);
    expect(namen(eingerueckt.einheiten[1]!)).toEqual(['W:Freier Wagen', 'W:Wagen 2']);
    expect(namen(alleEinheiten(eingerueckt).find((e) => e.id === frei.id)!)).toEqual(['KF']);
    expect(istAufbauInhalt(eingerueckt)).toBe(true);
    // Ohne Einrücken bleibt es ein Umsortieren; ein freier Wagen nimmt keinen freien Wagen auf.
    expect(
      verschiebeImBaum(
        mitFrei,
        ort('einheit', frei.id, frei.id, frei.id, 0),
        ort('einheit', a.frei.id, a.frei.id, a.frei.id, 0),
        'tiefer',
      ),
    ).toBe(mitFrei);
    // Zurück auf oberste Ebene, hinter F2.
    const heraus = verschiebeImBaum(
      eingerueckt,
      ort('einheit', frei.id, a.f2.id, a.f2.id, 1),
      ort('einheit', a.f2.id, a.f2.id, a.f2.id, 0),
      'hoeher',
    );
    expect(heraus.einheiten.map((e) => e.name)).toEqual(['F1', 'F2', 'Freier Wagen', 'Frei']);
    expect(namen(heraus.einheiten[1]!)).toEqual(['W:Wagen 2']);
    expect(istAufbauInhalt(heraus)).toBe(true);
  });
});

describe('Herkunft aus einer Beladung', () => {
  const herkunft = {
    beladungId: testId(401),
    wagenId: testId(301),
    kisteId: testId(101),
  };
  const mitFreiem = () => {
    const einheit = testEinheit({ id: testId(50) });
    const inhalt = freienArtikelHinzufuegen(
      testAufbauInhalt([einheit]),
      einheit.id,
      'Tape',
      'Rolle',
      2,
      lager.id,
    );
    const eintrag = inhalt.einheiten[0].inhalt[0];
    return { inhalt, einheitId: einheit.id, eintragId: eintrag.id };
  };

  it('setzt die Herkunft und ersetzt dabei Lager und Platz', () => {
    const { inhalt, einheitId, eintragId } = mitFreiem();
    const neu = eintragAendern(inhalt, einheitId, eintragId, { herkunft });
    const eintrag = neu.einheiten[0].inhalt[0];
    expect(eintrag).toMatchObject({ lagerId: null, herkunft });
    expect('platzId' in eintrag).toBe(false);
  });

  it('wählt die Person danach wieder ein Lager, fällt die Herkunft weg', () => {
    const { inhalt, einheitId, eintragId } = mitFreiem();
    const mit = eintragAendern(inhalt, einheitId, eintragId, { herkunft });
    const zurueck = eintragAendern(mit, einheitId, eintragId, { lagerId: lager.id });
    const eintrag = zurueck.einheiten[0].inhalt[0];
    expect(eintrag).toMatchObject({ lagerId: lager.id });
    expect('herkunft' in eintrag).toBe(false);
    // „Kein Lager“ entfernt die Herkunft ebenfalls, `null` für die Herkunft auch.
    expect(
      'herkunft' in
        eintragAendern(mit, einheitId, eintragId, { lagerId: null }).einheiten[0].inhalt[0],
    ).toBe(false);
    expect(
      'herkunft' in
        eintragAendern(mit, einheitId, eintragId, { herkunft: null }).einheiten[0].inhalt[0],
    ).toBe(false);
  });

  it('Menge und Bemerkung ändern die Herkunft nicht', () => {
    const { inhalt, einheitId, eintragId } = mitFreiem();
    const mit = eintragAendern(inhalt, einheitId, eintragId, { herkunft });
    const neu = eintragAendern(mit, einheitId, eintragId, { menge: 5, bemerkung: 'x' });
    expect(neu.einheiten[0].inhalt[0]).toMatchObject({ menge: 5, bemerkung: 'x', herkunft });
  });

  it('gilt auch für einen Katalogartikel', () => {
    const einheit = testEinheit({ id: testId(51) });
    const inhalt = artikelHinzufuegen(testAufbauInhalt([einheit]), einheit.id, wasser, 2);
    const eintragId = inhalt.einheiten[0].inhalt[0].id;
    const neu = eintragAendern(inhalt, einheit.id, eintragId, { herkunft });
    expect(neu.einheiten[0].inhalt[0]).toMatchObject({ lagerId: null, herkunft });
  });
});
