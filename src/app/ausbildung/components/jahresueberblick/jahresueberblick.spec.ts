import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Termin, leererTermin } from '../../models/plan.model';
import { baueHiorgAbgleich } from '../../services/hiorg-abgleich';
import { baueWochenraster } from '../../services/plan-raster';
import { Jahresueberblick } from './jahresueberblick';

function termin(datum: string, aenderung: Partial<Termin> = {}): Termin {
  return { ...leererTermin(datum), ...aenderung };
}

describe('Jahresueberblick', () => {
  let fixture: ComponentFixture<Jahresueberblick>;
  const element = () => fixture.nativeElement as HTMLElement;
  const zellen = () => [...element().querySelectorAll<HTMLButtonElement>('.zelle')];

  beforeEach(() => {
    TestBed.configureTestingModule({});
    const termine = [
      termin('2026-03-02', { thema: 'Erfundenes SAN-Thema', kategorie: 'SAN' }),
      termin('2026-03-09'),
    ];
    fixture = TestBed.createComponent(Jahresueberblick);
    fixture.componentRef.setInput('wochen', baueWochenraster(2026, termine, new Map(), 'Mo'));
    fixture.componentRef.setInput('abgleich', baueHiorgAbgleich([], termine, 2026));
    fixture.componentRef.setInput('heute', '2026-03-04');
    fixture.detectChanges();
  });

  it('zeigt zwölf Monatszeilen mit den Diensttagen', () => {
    expect(element().querySelectorAll('.zeile')).toHaveLength(12);
    expect(zellen().some((z) => z.textContent?.includes('Erfundenes SAN-Thema'))).toBe(true);
  });

  it('kennzeichnet Lücken und zählt sie in den Kennzahlen', () => {
    const luecken = zellen().filter((z) => z.classList.contains('luecke'));

    expect(luecken.length).toBeGreaterThan(0);
    expect(luecken[0]!.textContent).toContain('Lücke');
    expect(element().querySelector('.kennzahl.warn b')?.textContent?.trim()).toBe(
      String(luecken.length),
    );
  });

  it('meldet das Datum des angeklickten Tages', () => {
    const gewaehlt: string[] = [];
    fixture.componentInstance.tagGewaehlt.subscribe((d) => gewaehlt.push(d));

    zellen()
      .find((z) => z.textContent?.includes('Erfundenes SAN-Thema'))!
      .click();

    expect(gewaehlt).toEqual(['2026-03-02']);
  });

  it('zeigt je Monat die Belegung der Diensttage', () => {
    const maerz = element().querySelectorAll('.zeile')[2]!;

    expect(maerz.querySelector('.mon')?.textContent?.trim()).toBe('MÄR');
    expect(maerz.querySelector('.zaehl')?.textContent?.trim()).toBe('1/5');
    expect(maerz.querySelector('.zaehl')?.classList).toContain('warn');
  });

  it('nennt den Abstand zu heute für bevorstehende Tage und umrandet den laufenden Monat', () => {
    const maerz = element().querySelectorAll('.zeile')[2]!;
    const pillen = [...maerz.querySelectorAll('.abstand')].map((p) => p.textContent?.trim());

    // Heute ist Mittwoch, der 4. März: der 9. liegt in 5 Tagen, der 16. in 12, der 23. in 19.
    expect(pillen).toEqual(['in 5 Tagen', 'in 12 Tagen']);
    expect(maerz.classList).toContain('laufend');
    expect(element().querySelectorAll('.zeile.laufend')).toHaveLength(1);
  });

  it('bietet das Anlegen nur an einer Lücke an und meldet deren Datum', () => {
    const angelegt: string[] = [];
    fixture.componentInstance.anlegen.subscribe((d) => angelegt.push(d));
    const knoepfe = element().querySelectorAll<HTMLButtonElement>('.anlegen');

    expect(knoepfe.length).toBe(element().querySelectorAll('.zelle.luecke').length);
    knoepfe[0]!.click();
    expect(angelegt).toEqual(['2026-01-05']);
  });

  it('meldet eine Ablage auf einem belegten Tag als Ablage auf den Termin', () => {
    const abgelegt: string[] = [];
    fixture.componentInstance.aufTerminAbgelegt.subscribe((a) => abgelegt.push(a.ziel.datum!));
    const zelle = fixture.componentInstance
      .monate()
      .flatMap((m) => m.zellen)
      .find((z) => z.datum === '2026-03-02')!;

    fixture.componentInstance.abgelegt({} as never, zelle);

    expect(abgelegt).toEqual(['2026-03-02']);
  });

  it('meldet eine Ablage auf einer Lücke als Ablage auf den Tag', () => {
    const tage: string[] = [];
    fixture.componentInstance.aufLeeremTagAbgelegt.subscribe((a) => tage.push(a.datum));
    const luecke = fixture.componentInstance
      .monate()
      .flatMap((m) => m.zellen)
      .find((z) => z.luecke && !z.feiertag)!;

    fixture.componentInstance.abgelegt({} as never, luecke);

    expect(tage).toEqual([luecke.datum]);
  });
});
