import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { erzeugeTestfahrzeug } from '../../testing/fahrzeug-testdaten';
import { FahrzeugZeile, type FahrzeugZweck } from './fahrzeug-zeile';

describe('FahrzeugZeile', () => {
  function links(zweck: FahrzeugZweck): (string | null)[] {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const ansicht = TestBed.createComponent(FahrzeugZeile);
    ansicht.componentRef.setInput('fahrzeug', erzeugeTestfahrzeug({ id: 'f1' }));
    ansicht.componentRef.setInput('zweck', zweck);
    ansicht.detectChanges();
    return Array.from((ansicht.nativeElement as HTMLElement).querySelectorAll('a')).map((a) =>
      a.getAttribute('href'),
    );
  }

  it('öffnet die Akte und bietet daneben die Kilometererfassung an', () => {
    expect(links('akte')).toEqual(['/fahrzeuge/f1', '/fahrzeuge/f1/km']);
  });

  it('führt bei gewähltem Zweck direkt zum Ziel', () => {
    expect(links('kilometer')).toEqual(['/fahrzeuge/f1/km']);
  });

  it('öffnet zum Schadenmelden den Reiter Formulare', () => {
    expect(links('schaden')).toEqual(['/fahrzeuge/f1?reiter=formulare']);
  });
});
