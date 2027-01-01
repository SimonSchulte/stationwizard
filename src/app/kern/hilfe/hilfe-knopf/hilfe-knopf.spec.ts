import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HilfeKnopf } from './hilfe-knopf';

describe('HilfeKnopf', () => {
  it('öffnet das passende Kapitel und wechselt über „Siehe auch“ im selben Panel', async () => {
    Element.prototype.scrollIntoView ??= () => undefined;
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HilfeKnopf);
    fixture.componentRef.setInput('ziel', 'fahrzeugakte/wartung');
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    const panel = await vi.waitFor(
      () => {
        const element = document.querySelector('app-hilfe-panel');
        expect(element?.textContent).toContain('Fahrzeugakte');
        return element as HTMLElement;
      },
      { timeout: 5000 },
    );
    expect(document.activeElement?.id).toBe('hilfe-fahrzeugakte-wartung');
    expect(panel.querySelector('a[target="_blank"]')?.getAttribute('href')).toBe(
      '#/hilfe/fahrzeugakte/wartung',
    );

    panel.querySelector<HTMLElement>('.siehe a[href="#/hilfe/vorgang"]')?.click();
    await fixture.whenStable();
    expect(panel.querySelector('h2')?.textContent).toContain('Vorgang');

    panel.querySelector<HTMLElement>('button[aria-label="Zurück"]')?.click();
    await fixture.whenStable();
    expect(panel.querySelector('h2')?.textContent).toContain('Fahrzeugakte');
  });
});
