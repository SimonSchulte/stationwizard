import { describe, expect, it } from 'vitest';
import type { HiorgPerson } from '../../kern/hiorg/hiorg-personal.service';
import {
  ZEILEN_ERSTE_SEITE,
  ZEILEN_FOLGESEITE,
  funktionAusGruppe,
  istAusgeschlossen,
  seitenAufteilen,
  standardGruppeFinden,
  teilnehmendeAuswaehlen,
} from './teilnehmendenliste';

function person(nachname: string, vorname: string, gruppen: string[]): HiorgPerson {
  return { id: `${nachname}-${vorname}`, nachname, vorname, gruppen, qualifikationen: [] };
}

const namen = (personen: HiorgPerson[]) => personen.map((p) => `${p.nachname}, ${p.vorname}`);

describe('teilnehmendeAuswaehlen', () => {
  const personal = [
    person('Zander', 'Kim', ['OV Bielefeld']),
    person('Özer', 'Mika', ['OV Bielefeld', 'Sanität']),
    person('Ahorn', 'Robin', ['Sanität']),
    person('Ahorn', 'Alex', [' OV Bielefeld ']),
    person('Fremd', 'Toni', ['OV Werther']),
    person('', 'EFD Einsatzleiter', ['OV Bielefeld']),
    person('Schnittstelle', 'Heda', ['Sanität']),
  ];

  it('sortiert nach Nachname und Vorname und lässt die Funktionskonten weg', () => {
    expect(namen(teilnehmendeAuswaehlen(personal, ['OV Bielefeld']))).toEqual([
      'Ahorn, Alex',
      'Özer, Mika',
      'Zander, Kim',
    ]);
  });

  it('erweitert um weitere Gruppen, ohne jemanden doppelt aufzunehmen', () => {
    expect(namen(teilnehmendeAuswaehlen(personal, ['OV Bielefeld', 'Sanität']))).toEqual([
      'Ahorn, Alex',
      'Ahorn, Robin',
      'Özer, Mika',
      'Zander, Kim',
    ]);
  });

  it('nimmt ohne gewählte Gruppe niemanden auf', () => {
    expect(teilnehmendeAuswaehlen(personal, [])).toEqual([]);
  });
});

describe('istAusgeschlossen', () => {
  it('erkennt die Konten in jedem Namensfeld, aber keine anderen Personen', () => {
    expect(istAusgeschlossen({ nachname: '', vorname: 'Heda Schnittstelle' })).toBe(true);
    expect(istAusgeschlossen({ nachname: 'EFD  einsatzleiter', vorname: ' ' })).toBe(true);
    expect(istAusgeschlossen({ nachname: 'Muster', vorname: 'Heda' })).toBe(false);
    expect(istAusgeschlossen({ nachname: '', vorname: 'Erika' })).toBe(false);
  });
});

describe('Gruppen', () => {
  it('findet die Standardgruppe in der Schreibweise von HiOrg', () => {
    expect(standardGruppeFinden(['Sanität', 'Ov  Bielefeld'])).toBe('Ov  Bielefeld');
    expect(standardGruppeFinden(['Sanität'])).toBeUndefined();
  });

  it('trägt je Person eine gewählte Gruppe ein, die Standardgruppe zuerst', () => {
    const beide = { gruppen: ['Sanität', 'OV Bielefeld'] };
    expect(funktionAusGruppe(beide, ['OV Bielefeld', 'Sanität'])).toBe('OV Bielefeld');
    expect(funktionAusGruppe(beide, ['Sanität'])).toBe('Sanität');
    expect(funktionAusGruppe(beide, ['OV Werther'])).toBe('');
  });
});

describe('seitenAufteilen', () => {
  const liste = (anzahl: number) =>
    Array.from({ length: anzahl }, (_, i) => ({
      name: `N${i + 1}`,
      vorname: 'V',
      funktion: '',
    }));

  it.each([
    [1, 2],
    [ZEILEN_ERSTE_SEITE, 2],
    [ZEILEN_ERSTE_SEITE + 1, 3],
    [ZEILEN_ERSTE_SEITE + ZEILEN_FOLGESEITE, 3],
    [ZEILEN_ERSTE_SEITE + ZEILEN_FOLGESEITE + 1, 4],
  ])('legt für %i Personen %i Seiten an, die letzte ohne Namen', (anzahl, seiten) => {
    const ergebnis = seitenAufteilen(liste(anzahl));
    expect(ergebnis).toHaveLength(seiten);
    expect(ergebnis.at(-1)!.every((zeile) => zeile.name === '')).toBe(true);
    expect(ergebnis.at(-2)!.some((zeile) => zeile.name !== '')).toBe(true);
    const alle = ergebnis.flat();
    expect(alle.filter((zeile) => zeile.name)).toHaveLength(anzahl);
    expect(alle.map((zeile) => zeile.nr)).toEqual(alle.map((_, i) => i + 1));
  });
});
