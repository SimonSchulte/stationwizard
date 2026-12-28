import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Filterbereich } from './filterbereich';

describe('Filterbereich', () => {
  it('nennt die Zahl der gesetzten Filter und klappt auf', () => {
    const ansicht = TestBed.createComponent(Filterbereich);
    ansicht.componentRef.setInput('aktiv', 2);
    ansicht.detectChanges();
    const element = ansicht.nativeElement as HTMLElement;
    const knopf = element.querySelector<HTMLButtonElement>('.schalter')!;
    expect(knopf.textContent).toContain('Filter (2)');
    expect(knopf.getAttribute('aria-expanded')).toBe('false');
    knopf.click();
    ansicht.detectChanges();
    expect(knopf.getAttribute('aria-expanded')).toBe('true');
    const inhalt = element.querySelector('.filter-inhalt')!;
    expect(inhalt.classList).toContain('offen');
    expect(knopf.getAttribute('aria-controls')).toBe(inhalt.id);
  });
});
