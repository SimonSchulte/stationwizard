import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import {
  eintragAendern,
  freienArtikelHinzufuegen,
  freieKisteHinzufuegen,
  kistenZiele,
} from '../../services/aufbau-bearbeiten';
import { testAufbauInhalt, testEinheit } from '../../testing/aufbau-testdaten';
import { EintragAenderung, EinheitDetail } from './einheit-detail';

function erzeuge() {
  const einheit = testEinheit({ name: 'Ohne Ziel' });
  let inhalt = testAufbauInhalt([einheit]);
  inhalt = freieKisteHinzufuegen(inhalt, einheit.id, 'Hockerkocher', 1);
  inhalt = freienArtikelHinzufuegen(inhalt, einheit.id, 'Hockerkoche', '', 2);
  const fixture = TestBed.createComponent(EinheitDetail);
  fixture.componentRef.setInput('einheit', inhalt.einheiten[0]);
  fixture.componentRef.setInput('lager', []);
  fixture.componentRef.setInput('artikel', []);
  fixture.componentRef.setInput('kisten', []);
  fixture.componentRef.setInput('aufbauKisten', kistenZiele(inhalt));
  fixture.detectChanges();
  const geaendert: EintragAenderung[] = [];
  fixture.componentInstance.eintragGeaendert.subscribe((a) => geaendert.push(a));
  return { fixture, element: fixture.nativeElement as HTMLElement, geaendert, inhalt };
}

describe('EinheitDetail', () => {
  it('benennt einen freien Artikel um und meldet nur echte Änderungen', () => {
    const { element, geaendert, inhalt } = erzeuge();
    const feld = [...element.querySelectorAll<HTMLInputElement>('input')].find(
      (f) => f.value === 'Hockerkoche',
    )!;
    feld.value = '  Hockerkocher ';
    feld.dispatchEvent(new Event('change'));
    expect(geaendert).toEqual([
      { eintragId: inhalt.einheiten[0]!.inhalt[1]!.id, name: 'Hockerkocher' },
    ]);
    feld.value = 'Hockerkoche';
    feld.dispatchEvent(new Event('change'));
    feld.value = ' ';
    feld.dispatchEvent(new Event('change'));
    expect(geaendert).toHaveLength(1);
    expect(feld.value).toBe('Hockerkoche');
  });

  it('bietet für einen losen Artikel „In eine Kiste legen“ an, nicht für eine Kiste', () => {
    const { element } = erzeuge();
    const knoepfe = element.querySelectorAll('button[aria-label="In eine Kiste legen"]');
    expect(knoepfe).toHaveLength(1);
  });

  it('bietet ohne Kisten im Aufbau keine Kistenwahl an', () => {
    const { fixture, element } = erzeuge();
    fixture.componentRef.setInput('aufbauKisten', []);
    fixture.detectChanges();
    expect(element.querySelector('button[aria-label="In eine Kiste legen"]')).toBeNull();
  });

  describe('Herkunft aus einer Beladung', () => {
    const herkunft = {
      beladungId: '00000000-0000-4000-8000-000000000401',
      wagenId: '00000000-0000-4000-8000-000000000301',
      kisteId: null,
    };
    const ziel = {
      schluessel: `${herkunft.beladungId}/${herkunft.wagenId}/-`,
      herkunft,
      text: '72 GW BT02 › Wagen 1, Küche',
    };
    const lagerWahl = (fixture: { componentInstance: unknown }) =>
      fixture.componentInstance as unknown as {
        lagerOderHerkunftGewaehlt(eintragId: string, wert: string | null): void;
      };

    it('meldet die gewählte Herkunft, ein Lager und „Kein Lager“ getrennt', () => {
      const { fixture, geaendert, inhalt } = erzeuge();
      fixture.componentRef.setInput('herkunftsziele', [ziel]);
      fixture.detectChanges();
      const eintragId = inhalt.einheiten[0]!.inhalt[1]!.id;
      lagerWahl(fixture).lagerOderHerkunftGewaehlt(eintragId, `h:${ziel.schluessel}`);
      lagerWahl(fixture).lagerOderHerkunftGewaehlt(
        eintragId,
        '00000000-0000-4000-8000-000000000001',
      );
      lagerWahl(fixture).lagerOderHerkunftGewaehlt(eintragId, null);
      expect(geaendert).toEqual([
        { eintragId, herkunft },
        { eintragId, lagerId: '00000000-0000-4000-8000-000000000001' },
        { eintragId, lagerId: null },
      ]);
    });

    it('ignoriert die Auswahl einer nicht mehr vorhandenen Herkunft', () => {
      const { fixture, geaendert, inhalt } = erzeuge();
      lagerWahl(fixture).lagerOderHerkunftGewaehlt(
        inhalt.einheiten[0]!.inhalt[1]!.id,
        'h:weg/weg/-',
      );
      expect(geaendert).toEqual([]);
    });

    it('zeigt bei einem Artikel mit Herkunft kein „kein Lager“ und keine Platzwahl', () => {
      const einheit = testEinheit({ name: 'Wagen' });
      const inhalt = eintragAendern(
        freienArtikelHinzufuegen(testAufbauInhalt([einheit]), einheit.id, 'Tape', 'Rolle', 1),
        einheit.id,
        '',
        {},
      );
      const eintragId = inhalt.einheiten[0]!.inhalt[0]!.id;
      const mit = eintragAendern(inhalt, einheit.id, eintragId, { herkunft });
      const fixture = TestBed.createComponent(EinheitDetail);
      fixture.componentRef.setInput('einheit', mit.einheiten[0]);
      fixture.componentRef.setInput('lager', []);
      fixture.componentRef.setInput('artikel', []);
      fixture.componentRef.setInput('kisten', []);
      fixture.componentRef.setInput('herkunftsziele', [ziel]);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      expect(element.textContent).not.toContain('kein Lager');
      expect(element.querySelector('mat-select[aria-label="Platz"]')).toBeNull();
    });
  });
});
