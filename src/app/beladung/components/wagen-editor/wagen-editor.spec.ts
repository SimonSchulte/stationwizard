import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BeladungWagen } from '../../models/beladung.model';
import { WagenEditor } from './wagen-editor';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const kisten = [
  { id: id(101), name: 'Geschirrkiste' },
  { id: id(102), name: 'Topfkiste' },
];

function erzeuge(wagen: BeladungWagen) {
  const fixture = TestBed.createComponent(WagenEditor);
  fixture.componentRef.setInput('wagen', wagen);
  fixture.componentRef.setInput('nummer', 2);
  fixture.componentRef.setInput('flaeche', { spalten: 2, zeilen: 3 });
  fixture.componentRef.setInput('kisten', kisten);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

const wagen: BeladungWagen = {
  id: id(1),
  name: 'Küche',
  untertitel: '',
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
});
