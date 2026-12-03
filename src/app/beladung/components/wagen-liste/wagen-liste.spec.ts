import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BeladungWagen } from '../../models/beladung.model';
import { WagenListe } from './wagen-liste';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const wagen = (n: number, platz: BeladungWagen['platz'] = null): BeladungWagen => ({
  id: id(n),
  name: `Wagen ${n}`,
  untertitel: n === 1 ? 'Gas' : '',
  material: [],
  platz,
  kisten: n === 1 ? [{ kisteId: id(100), anzahl: 3 }] : [],
});

function erzeuge(liste: BeladungWagen[], voll = false) {
  const fixture = TestBed.createComponent(WagenListe);
  fixture.componentRef.setInput('wagen', liste);
  fixture.componentRef.setInput('voll', voll);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('WagenListe', () => {
  it('nummeriert in der Reihenfolge und zählt Kisten, ohne Platz wird genannt', () => {
    const { element } = erzeuge([
      wagen(1, { zeile: 1, spalte: 1, laenge: 1, breite: 1 }),
      wagen(2),
    ]);
    const zeilen = [...element.querySelectorAll('.zeile')];
    expect(zeilen.map((z) => z.querySelector('.nummer')?.textContent?.trim())).toEqual(['1', '2']);
    expect(zeilen[0].textContent).toContain('3 Kisten');
    expect(zeilen[0].textContent).toContain('Gas');
    expect(zeilen[1].textContent).toContain('0 Kisten, ohne Platz');
  });

  it('sperrt Pfeile am Anfang und Ende und meldet Verschieben und Entfernen', () => {
    const { fixture, element } = erzeuge([wagen(1), wagen(2)]);
    const zeilen = element.querySelectorAll('.zeile');
    const knoepfe = (z: Element) => [...z.querySelectorAll('button')];
    expect(knoepfe(zeilen[0])[0].disabled).toBe(true); // nach oben beim ersten
    expect(knoepfe(zeilen[1])[1].disabled).toBe(true); // nach unten beim letzten
    const verschoben: unknown[] = [];
    const entfernt: string[] = [];
    fixture.componentInstance.verschoben.subscribe((v) => verschoben.push(v));
    fixture.componentInstance.entfernt.subscribe((v) => entfernt.push(v));
    knoepfe(zeilen[0])[1].click();
    knoepfe(zeilen[1])[2].click();
    expect(verschoben).toEqual([{ id: id(1), schritt: 1 }]);
    expect(entfernt).toEqual([id(2)]);
  });

  it('fügt einen Wagen mit Namen hinzu und lehnt leere Namen und die Grenze ab', () => {
    const { fixture, element } = erzeuge([], false);
    const hinzugefuegt: string[] = [];
    fixture.componentInstance.hinzugefuegt.subscribe((n) => hinzugefuegt.push(n));
    const eingabe = element.querySelector('input')!;
    const absenden = () => element.querySelector('form')!.dispatchEvent(new Event('submit'));
    absenden();
    expect(hinzugefuegt).toEqual([]);
    eingabe.value = '  Küche ';
    eingabe.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    absenden();
    expect(hinzugefuegt).toEqual(['Küche']);
    fixture.detectChanges();
    expect(eingabe.value).toBe('');

    fixture.componentRef.setInput('voll', true);
    fixture.detectChanges();
    expect(element.textContent).toContain('Mehr Wagen sind nicht möglich.');
    eingabe.value = 'Noch einer';
    eingabe.dispatchEvent(new Event('input'));
    absenden();
    expect(hinzugefuegt).toEqual(['Küche']);
  });
});

describe('WagenListe: Ziehen', () => {
  const TYP = 'application/x-stationwizard-wagen';
  const ereignis = (art: string, wagenId: string | null) => {
    const ablage = new Map<string, string>();
    if (wagenId) ablage.set(TYP, wagenId);
    const e = new Event(art, { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'dataTransfer', {
      value: {
        types: wagenId ? [TYP] : [],
        setData: (t: string, v: string) => ablage.set(t, v),
        getData: (t: string) => ablage.get(t) ?? '',
        dropEffect: 'none',
        effectAllowed: 'none',
      },
    });
    return e;
  };

  it('sortiert um, wenn ein Wagen auf eine andere Zeile fällt', () => {
    const { fixture, element } = erzeuge([wagen(1), wagen(2), wagen(3)]);
    const verschoben: unknown[] = [];
    fixture.componentInstance.verschoben.subscribe((v) => verschoben.push(v));
    const zeilen = element.querySelectorAll<HTMLElement>('.zeile');
    expect(zeilen[0].getAttribute('draggable')).toBe('true');
    const darueber = ereignis('dragover', id(1));
    zeilen[2].dispatchEvent(darueber);
    fixture.detectChanges();
    expect(darueber.defaultPrevented).toBe(true);
    expect(zeilen[2].classList.contains('ziel')).toBe(true);
    zeilen[2].dispatchEvent(ereignis('drop', id(1)));
    zeilen[0].dispatchEvent(ereignis('drop', id(3)));
    expect(verschoben).toEqual([
      { id: id(1), schritt: 2 },
      { id: id(3), schritt: -2 },
    ]);
  });

  it('tut nichts bei der eigenen Zeile und bei Fremdem', () => {
    const { fixture, element } = erzeuge([wagen(1), wagen(2)]);
    const verschoben: unknown[] = [];
    fixture.componentInstance.verschoben.subscribe((v) => verschoben.push(v));
    const zeilen = element.querySelectorAll<HTMLElement>('.zeile');
    zeilen[0].dispatchEvent(ereignis('drop', id(1)));
    zeilen[1].dispatchEvent(ereignis('drop', null));
    expect(verschoben).toEqual([]);
  });
});
