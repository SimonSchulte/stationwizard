import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HILFE_EINTRAEGE } from '../kern/hilfe/hilfe-inhalt';
import { HILFE_ROUTE } from './hilfe.routes';
import { HilfeSeite } from './hilfe-seite';

describe('HilfeSeite', () => {
  let gesprungen: string[];

  beforeEach(() => {
    gesprungen = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      gesprungen.push(this.id);
    };
    TestBed.configureTestingModule({ providers: [provideRouter([HILFE_ROUTE])] });
  });

  it('zeigt alle Kapitel zum Durchlesen', async () => {
    const ansicht = await RouterTestingHarness.create();
    await ansicht.navigateByUrl('/hilfe', HilfeSeite);
    await ansicht.fixture.whenStable();
    const ueberschriften = ansicht.routeNativeElement?.querySelectorAll('app-hilfe-kapitel h2');
    expect(ueberschriften).toHaveLength(HILFE_EINTRAEGE.length);
    expect(gesprungen).toEqual([]);
  });

  it('springt über die Adresse zum Abschnitt und bei einem Verweis ohne Neuaufbau weiter', async () => {
    const ansicht = await RouterTestingHarness.create();
    const seite = await ansicht.navigateByUrl('/hilfe/fahrzeugakte/wartung', HilfeSeite);
    await ansicht.fixture.whenStable();
    expect(gesprungen).toContain('hilfe-fahrzeugakte-wartung');

    ansicht.routeNativeElement
      ?.querySelector<HTMLElement>('.siehe a[href="#/hilfe/postfach"]')
      ?.click();
    await ansicht.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/hilfe/postfach');
    expect(gesprungen.at(-1)).toBe('hilfe-postfach');
    expect(ansicht.routeDebugElement?.componentInstance).toBe(seite);
  });

  it('filtert Kapitel und Inhaltsverzeichnis über die Suche', async () => {
    const ansicht = await RouterTestingHarness.create();
    await ansicht.navigateByUrl('/hilfe', HilfeSeite);
    await ansicht.fixture.whenStable();
    const feld = ansicht.routeNativeElement?.querySelector('input') as HTMLInputElement;
    feld.value = 'Ehrennadel';
    feld.dispatchEvent(new Event('input'));
    await ansicht.fixture.whenStable();
    const titel = [...(ansicht.routeNativeElement?.querySelectorAll('h2') ?? [])].map((h) =>
      h.textContent?.trim(),
    );
    expect(titel).toEqual(['Ehrungsmanager']);
  });
});
