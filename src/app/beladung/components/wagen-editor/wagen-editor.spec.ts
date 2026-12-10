import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BeladungWagen } from '../../models/beladung.model';
import { WagenEditor } from './wagen-editor';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const kisten = [
  { id: id(101), name: 'Geschirrkiste' },
  { id: id(102), name: 'Topfkiste' },
];

function erzeuge(
  wagen: BeladungWagen,
  artikel: { id: string; name: string; einheit: string }[] = [],
) {
  const fixture = TestBed.createComponent(WagenEditor);
  fixture.componentRef.setInput('wagen', wagen);
  fixture.componentRef.setInput('nummer', 2);
  fixture.componentRef.setInput('flaeche', { spalten: 2, zeilen: 3 });
  fixture.componentRef.setInput('kisten', kisten);
  fixture.componentRef.setInput('artikel', artikel);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

const wagen: BeladungWagen = {
  id: id(1),
  name: 'Küche',
  untertitel: '',
  material: [],
  platz: { zeile: 1, spalte: 1, laenge: 1, breite: 1 },
  kisten: [{ kisteId: id(101), anzahl: 3 }],
};

describe('WagenEditor', () => {
  it('zeigt Nummer, berechneten Platztext und die Kisten mit Name und Anzahl', () => {
    const { element } = erzeuge(wagen);
    expect(element.textContent).toContain('Wagen 2');
    expect(element.textContent).toContain('Auf dem Zettel: vorn, links');
    expect(element.querySelector('.kistenname')?.textContent).toContain('Geschirrkiste');
    expect(element.querySelector<HTMLInputElement>('input[type=number]')?.value).toBe('3');
  });

  it('ohne Platz fehlen Spalte, Länge und Breite und der Text nennt es', () => {
    const { element } = erzeuge({ ...wagen, platz: null });
    expect(element.textContent).toContain('ohne Platz im LKW');
    expect(element.textContent).not.toContain('Spalte (links nach rechts)');
  });

  it('meldet Anzahl, Entfernen und Namensänderung', () => {
    const { fixture, element } = erzeuge(wagen);
    const anzahlen: unknown[] = [];
    const entfernt: string[] = [];
    const texte: unknown[] = [];
    fixture.componentInstance.anzahlGeaendert.subscribe((a) => anzahlen.push(a));
    fixture.componentInstance.kisteEntfernt.subscribe((k) => entfernt.push(k));
    fixture.componentInstance.textGeaendert.subscribe((t) => texte.push(t));

    const anzahl = element.querySelector<HTMLInputElement>('input[type=number]')!;
    anzahl.value = '5';
    anzahl.dispatchEvent(new Event('change'));
    anzahl.value = '0';
    anzahl.dispatchEvent(new Event('change'));
    expect(anzahlen).toEqual([{ kisteId: id(101), anzahl: 5 }]);
    expect(anzahl.value).toBe('3'); // ungültige Eingabe: Feld zeigt wieder den gespeicherten Wert

    element.querySelector<HTMLButtonElement>('button[aria-label="Kiste entfernen"]')!.click();
    expect(entfernt).toEqual([id(101)]);

    const name = element.querySelector<HTMLInputElement>('input:not([type=number])')!;
    name.value = 'Kochen';
    name.dispatchEvent(new Event('change'));
    expect(texte).toEqual([{ name: 'Kochen' }]);
  });

  it('bietet nur Kisten an, die noch nicht auf dem Wagen stehen', () => {
    const { fixture } = erzeuge(wagen);
    const verfuegbar = (
      fixture.componentInstance as unknown as { verfuegbar(): { id: string }[] }
    ).verfuegbar();
    expect(verfuegbar.map((k) => k.id)).toEqual([id(102)]);
  });

  it('zeigt Material mit Katalogname und freiem Namen und meldet Änderungen', () => {
    const { fixture, element } = erzeuge(
      {
        ...wagen,
        material: [
          { art: 'artikel', id: id(701), artikelId: id(11), menge: 12, bemerkung: '' },
          {
            art: 'frei',
            id: id(801),
            name: 'Gaffa-Tape',
            einheit: 'Rolle',
            menge: 1,
            bemerkung: '',
          },
        ],
      },
      [{ id: id(11), name: 'Teller', einheit: 'Stück' }],
    );
    const zeilen = element.querySelectorAll('.material li');
    expect(zeilen).toHaveLength(2);
    expect(zeilen[0].textContent).toContain('Teller');
    expect(zeilen[0].textContent).toContain('Stück');
    expect(zeilen[1].querySelector<HTMLInputElement>('input')?.value).toBe('Gaffa-Tape');

    const geaendert: unknown[] = [];
    const entfernt: string[] = [];
    fixture.componentInstance.materialGeaendert.subscribe((g) => geaendert.push(g));
    fixture.componentInstance.materialEntfernt.subscribe((i) => entfernt.push(i));
    const menge = zeilen[0].querySelector<HTMLInputElement>('.menge input')!;
    menge.value = '7,5';
    menge.dispatchEvent(new Event('change'));
    menge.value = 'abc';
    menge.dispatchEvent(new Event('change'));
    expect(geaendert).toEqual([{ id: id(701), menge: 7.5 }]);
    expect(menge.value).toBe('12');
    zeilen[1].querySelector<HTMLButtonElement>('button[aria-label="Material entfernen"]')!.click();
    expect(entfernt).toEqual([id(801)]);
  });

  it('fügt Katalogartikel über die Suche und freie Artikel über das Formular hinzu', () => {
    const { fixture, element } = erzeuge(wagen, [
      { id: id(11), name: 'Teller', einheit: 'Stück' },
      { id: id(12), name: 'Tasse', einheit: 'Stück' },
    ]);
    const komponente = fixture.componentInstance as unknown as {
      artikelGewaehlt(id: string): void;
      artikelTreffer(): { name: string }[];
      artikelSuche: (() => string) & { set(v: string): void };
    };
    const artikel: string[] = [];
    const frei: string[] = [];
    fixture.componentInstance.materialArtikelHinzugefuegt.subscribe((a) => artikel.push(a));
    fixture.componentInstance.materialFreiHinzugefuegt.subscribe((n) => frei.push(n));
    komponente.artikelSuche.set('tas');
    expect(komponente.artikelTreffer().map((t) => t.name)).toEqual(['Tasse']);
    komponente.artikelGewaehlt(id(12));
    expect(artikel).toEqual([id(12)]);
    expect(komponente.artikelSuche()).toBe('');

    const eingabe = element.querySelector<HTMLInputElement>('form.frei input')!;
    eingabe.value = '  Gaffa-Tape ';
    eingabe.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    element.querySelector('form.frei')!.dispatchEvent(new Event('submit'));
    expect(frei).toEqual(['Gaffa-Tape']);
  });
});
