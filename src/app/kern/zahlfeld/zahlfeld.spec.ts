import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MeldungsDienst } from '../zustand/meldungs-dienst';
import { Zahlfeld } from './zahlfeld';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Zahlfeld],
  template: `<input
    appZahlfeld="betrag"
    [value]="wert()"
    (input)="wert.set($any($event.target).value)"
  />`,
})
class Testseite {
  readonly wert = signal('12,00');
}

describe('Zahlfeld', () => {
  const warnung = vi.fn();

  beforeEach(() => {
    warnung.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: MeldungsDienst, useValue: { warnung } }],
    });
  });

  function erzeuge() {
    const fixture = TestBed.createComponent(Testseite);
    fixture.detectChanges();
    const feld = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    const eingeben = (text: string) => {
      feld.dispatchEvent(new Event('focus'));
      feld.value = text;
      feld.dispatchEvent(new Event('input'));
      feld.dispatchEvent(new Event('change'));
    };
    return { feld, eingeben, seite: fixture.componentInstance };
  }

  it('ist ein Textfeld mit Zahlentastatur', () => {
    const { feld } = erzeuge();
    expect(feld.type).toBe('text');
    expect(feld.getAttribute('inputmode')).toBe('decimal');
  });

  it.each(['12,50', '1.250', ''])('lässt „%s“ stehen', (text) => {
    const { feld, eingeben, seite } = erzeuge();
    eingeben(text);
    expect(feld.value).toBe(text);
    expect(seite.wert()).toBe(text);
    expect(warnung).not.toHaveBeenCalled();
  });

  it('stellt nach einer unlesbaren Eingabe Feld und Zustand wieder her und sagt es', () => {
    const { feld, eingeben, seite } = erzeuge();
    eingeben('12,5o');
    expect(feld.value).toBe('12,00');
    expect(seite.wert()).toBe('12,00');
    expect(warnung).toHaveBeenCalledOnce();
  });
});
