import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { HiorgEintrag } from '../../models/hiorg-kalender.model';
import { Termin, leererTermin } from '../../models/plan.model';
import { baueHiorgAbgleich } from '../../services/hiorg-abgleich';
import { baueWochenraster } from '../../services/plan-raster';
import { Jahresraster } from './jahresraster';

function termin(datum: string, aenderung: Partial<Termin> = {}): Termin {
  return { ...leererTermin(datum), ...aenderung };
}

const DIENST: HiorgEintrag = {
  schluessel: 'dienst-1',
  beginn: '2026-03-07',
  ende: '2026-03-07',
  beginnZeit: '',
  endeZeit: '',
  name: 'Erfundener Sanitätsdienst',
  art: 'dienst',
  url: null,
  id: '1',
};

describe('Jahresraster', () => {
  let fixture: ComponentFixture<Jahresraster>;
  const element = () => fixture.nativeElement as HTMLElement;
  const zellen = () => [...element().querySelectorAll<HTMLButtonElement>('.zelle')];

  beforeEach(() => {
    TestBed.configureTestingModule({});
    const termine = [termin('2026-03-02', { thema: 'Erfundenes SAN-Thema', kategorie: 'SAN' })];
    fixture = TestBed.createComponent(Jahresraster);
    fixture.componentRef.setInput('wochen', baueWochenraster(2026, termine, new Map(), 'Mo'));
    fixture.componentRef.setInput('abgleich', baueHiorgAbgleich([DIENST], termine, 2026));
    fixture.componentRef.setInput('heute', '2026-03-04');
    fixture.detectChanges();
  });

  it('zeigt 31 Tageszeilen mit einer Zelle je vorhandenem Kalendertag', () => {
    expect(element().querySelectorAll('.zeile:not(.kopfzeile)')).toHaveLength(31);
    expect(zellen()).toHaveLength(365);
  });

  it('zeigt Plantermin und HiOrg-Dienst mit ihrer Bezeichnung', () => {
    const texte = zellen().map((z) => z.textContent ?? '');

    expect(texte.some((t) => t.includes('Erfundenes SAN-Thema'))).toBe(true);
    expect(texte.some((t) => t.includes('Erfundener Sanitätsdienst'))).toBe(true);
    expect(element().querySelector('.marke.art-dienst')).not.toBeNull();
  });

  it('meldet das Datum der angeklickten Zelle', () => {
    const gewaehlt: string[] = [];
    fixture.componentInstance.tagGewaehlt.subscribe((d) => gewaehlt.push(d));

    zellen()
      .find((z) => z.textContent?.includes('Erfundenes SAN-Thema'))!
      .click();

    expect(gewaehlt).toEqual(['2026-03-02']);
  });

  it('blendet HiOrg-Dienste über den Filter aus', () => {
    const dienste = [...element().querySelectorAll('mat-chip-option')].find((c) =>
      c.textContent?.includes('HiOrg-Dienste'),
    )!;

    dienste.querySelector<HTMLElement>('button')!.click();
    fixture.detectChanges();

    expect(element().querySelector('.marke.art-dienst')).toBeNull();
  });

  it('nennt den vollständigen Titel im Tooltip der Zelle', () => {
    const zelle = zellen().find((z) => z.title.includes('Erfundener Sanitätsdienst'))!;

    expect(zelle.title).toContain('7. März');
    expect(zelle.title).toContain('HiOrg-Dienst');
  });
});
