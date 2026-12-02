import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BeladungInhalt } from '../../models/beladung.model';
import { LadeflaechenPlan } from './ladeflaechen-plan';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function inhalt(): BeladungInhalt {
  return {
    ladeflaeche: { spalten: 2, zeilen: 3 },
    wagen: [
      {
        id: id(1),
        name: 'Küche',
        untertitel: '',
        material: [],
        platz: { zeile: 1, spalte: 1, laenge: 1, breite: 1 },
        kisten: [],
      },
      {
        id: id(2),
        name: 'Zelt',
        untertitel: '',
        material: [],
        platz: { zeile: 2, spalte: 1, laenge: 2, breite: 2 },
        kisten: [],
      },
      { id: id(3), name: 'Ohne Platz', untertitel: '', material: [], platz: null, kisten: [] },
    ],
  };
}

function erzeuge(wert: BeladungInhalt, gewaehlt: string | null = null) {
  const fixture = TestBed.createComponent(LadeflaechenPlan);
  fixture.componentRef.setInput('inhalt', wert);
  fixture.componentRef.setInput('gewaehlt', gewaehlt);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('LadeflaechenPlan', () => {
  it('zeichnet ein Feld je Wagen mit Platz und je freiem Stellplatz, nicht für Wagen ohne Platz', () => {
    const { element } = erzeuge(inhalt());
    const wagen = [...element.querySelectorAll('.feld.wagen')];
    expect(wagen.map((w) => w.querySelector('strong')?.textContent)).toEqual(['1', '2']);
    expect(element.querySelectorAll('.feld.frei')).toHaveLength(1); // 6 Plätze − 1 − 4
    expect(element.textContent).not.toContain('Ohne Platz');
    expect(element.textContent).toContain('Ein Stellplatz entspricht einer Europalette.');
  });

  it('belegt mehrere Stellplätze mit einem Feld', () => {
    const { element } = erzeuge(inhalt());
    const gross = element.querySelectorAll<HTMLElement>('.feld.wagen')[1];
    expect(gross.style.gridRow).toContain('span 2');
    expect(gross.style.gridColumn).toContain('span 2');
  });

  it('hebt den gewählten Wagen hervor und meldet Klick und Tastatur', () => {
    const { fixture, element } = erzeuge(inhalt(), id(1));
    const felder = element.querySelectorAll<HTMLElement>('.feld.wagen');
    expect(felder[0].classList.contains('gewaehlt')).toBe(true);
    expect(felder[1].classList.contains('gewaehlt')).toBe(false);
    const gewaehlt: string[] = [];
    fixture.componentInstance.wagenGewaehlt.subscribe((wert) => gewaehlt.push(wert));
    felder[1].click();
    felder[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(gewaehlt).toEqual([id(2), id(1)]);
  });

  it('markiert überschneidende Wagen', () => {
    const wert = inhalt();
    wert.wagen[1].platz = { zeile: 1, spalte: 1, laenge: 1, breite: 1 };
    const { element } = erzeuge(wert);
    expect(element.querySelectorAll('.feld.ueberschneidung')).toHaveLength(2);
  });
});
