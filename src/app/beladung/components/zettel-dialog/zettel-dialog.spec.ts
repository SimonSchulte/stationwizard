import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BeladungInhalt } from '../../models/beladung.model';
import { ZettelDialog, ZettelDialogDaten } from './zettel-dialog';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const inhalt: BeladungInhalt = {
  ladeflaeche: { spalten: 2, zeilen: 3 },
  faecher: [],
  wagen: [
    { id: id(1), name: 'Küche', untertitel: '', material: [], platz: null, kisten: [] },
    { id: id(2), name: 'Zelt', untertitel: '', material: [], platz: null, kisten: [] },
  ],
};
const fahrzeug = { id: id(9), funkrufname: 'GW Tech 01', kennzeichen: 'BI-JU 7202' };

describe('ZettelDialog', () => {
  const schliessen = vi.fn();

  function erzeuge(daten: Partial<ZettelDialogDaten> = {}) {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { titel: 'Typ', inhalt, fahrzeuge: [], fahrzeugId: null, ...daten },
        },
        { provide: MatDialogRef, useValue: { close: schliessen } },
      ],
    });
    const fixture = TestBed.createComponent(ZettelDialog);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  const drucken = (element: HTMLElement) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent?.includes('Zettel drucken'))!;

  beforeEach(() => schliessen.mockReset());

  it('wählt standardmäßig alle Zettelarten, alle Wagen und den heutigen Stand', () => {
    const { element } = erzeuge();
    drucken(element).click();
    const auswahl = schliessen.mock.calls[0][0];
    expect(auswahl).toMatchObject({
      arten: { lkw: true, wagen: true, kisten: true },
      wagenIds: null,
      fahrzeug: null,
    });
    expect(auswahl.stand).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('übernimmt ein einziges Fahrzeug der Beladung vor und gibt es mit der Auswahl zurück', () => {
    const { element } = erzeuge({ fahrzeuge: [fahrzeug] });
    drucken(element).click();
    expect(schliessen.mock.calls[0][0].fahrzeug).toEqual(fahrzeug);
  });

  it('bietet das Fahrzeug nicht an, wenn die Beladung keines hat, und die Wagenwahl erst ab zwei Wagen', () => {
    const { element } = erzeuge();
    expect(element.textContent).not.toContain('Fahrzeug');
    expect(element.textContent).toContain('Wagen (leer: alle)');
    const { element: einzel } = (() => {
      TestBed.resetTestingModule();
      return erzeuge({ inhalt: { ...inhalt, wagen: [inhalt.wagen[0]] } });
    })();
    expect(einzel.textContent).not.toContain('Wagen (leer: alle)');
  });

  it('sperrt das Drucken ohne Zettelart und bei einer Beladung ohne Wagen', () => {
    const { fixture, element } = erzeuge();
    const dialog = fixture.componentInstance as unknown as {
      artUmschalten(art: 'lkw' | 'wagen' | 'faecher' | 'kisten', an: boolean): void;
    };
    for (const art of ['lkw', 'wagen', 'faecher', 'kisten'] as const)
      dialog.artUmschalten(art, false);
    fixture.detectChanges();
    expect(drucken(element).disabled).toBe(true);
    drucken(element).click();
    expect(schliessen).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    const { element: leer } = erzeuge({ inhalt: { ...inhalt, wagen: [] } });
    expect(drucken(leer).disabled).toBe(true);
    expect(leer.textContent).toContain('Die Beladung hat noch keine Wagen oder Fächer.');
  });
});
