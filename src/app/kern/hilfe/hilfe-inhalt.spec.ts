import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { HILFE_BEREICHE } from './hilfe.model';
import {
  HILFE_EINTRAEGE,
  HILFE_KAPITEL,
  findeHilfe,
  hilfeVerweis,
  sucheHilfe,
} from './hilfe-inhalt';
import { zerlegeHilfeText } from './hilfe-text';

describe('Inhalt der Anleitung', () => {
  it('verweist nur auf vorhandene Kapitel und Abschnitte', () => {
    const verweise = HILFE_EINTRAEGE.flatMap(({ kapitel }) => kapitel.siehe ?? []);
    const unbekannt = verweise.filter((ziel) => {
      const stelle = findeHilfe(ziel);
      return !stelle || (ziel.includes('/') && stelle.abschnitt === null);
    });
    expect(unbekannt).toEqual([]);
  });

  it('hat in jedem Kapitel Inhalt und in keinem Text offene Auszeichnung', () => {
    for (const { id, kapitel } of HILFE_EINTRAEGE) {
      const abschnitte = Object.values(kapitel.abschnitte);
      expect(abschnitte.length, id).toBeGreaterThan(0);
      for (const abschnitt of abschnitte) expect(abschnitt.bloecke.length, id).toBeGreaterThan(0);
      const rest = zerlegeHilfeText(JSON.stringify(kapitel)).filter((t) => t.art === 'text');
      expect(
        rest.filter((t) => /\*\*|`/.test(t.text)),
        id,
      ).toEqual([]);
    }
  });

  it('hält die Kapitel eines Bereichs zusammen', () => {
    const folge = HILFE_EINTRAEGE.map((e) => e.kapitel.bereich);
    const wechsel = folge.filter((bereich, i) => bereich !== folge[i - 1]);
    expect(wechsel).toEqual([...HILFE_BEREICHE]);
  });

  it('verlinkt nur Seiten, die es gibt', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('kein Netz im Test'))),
    );
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    const ansicht = await RouterTestingHarness.create();
    for (const { kapitel } of HILFE_EINTRAEGE) {
      if (!kapitel.seite || kapitel.seite === '/') continue;
      await ansicht.navigateByUrl(kapitel.seite);
      // Ein unbekannter Pfad landet über die Auffangroute auf der Startseite.
      expect(router.url, kapitel.titel).not.toBe('/');
    }
    vi.unstubAllGlobals();
  }, 20_000);

  it('löst Ziele auf und fällt bei unbekanntem Abschnitt auf das Kapitel zurück', () => {
    expect(findeHilfe('fahrzeugakte/wartung')?.abschnitt).toBe('wartung');
    expect(findeHilfe('fahrzeugakte/gibt-es-nicht')?.abschnitt).toBeNull();
    expect(findeHilfe('fahrzeugakte/toString')?.abschnitt).toBeNull();
    expect(findeHilfe('gibt-es-nicht')).toBeNull();
    expect(hilfeVerweis('fahrzeugakte/wartung')?.titel).toBe('Fahrzeugakte: Wartung');
  });

  it('findet Kapitel über alle Suchworte, ohne Groß-/Kleinschreibung', () => {
    const ids = sucheHilfe('ehrennadel BRONZE').map((e) => e.id);
    expect(ids).toEqual(['ehrungen']);
    expect(sucheHilfe('  ')).toHaveLength(Object.keys(HILFE_KAPITEL).length);
    expect(sucheHilfe('xyzunbekannt')).toEqual([]);
  });
});

describe('zerlegeHilfeText', () => {
  it('trennt Beschriftungen und Eingabebeispiele vom Text', () => {
    expect(zerlegeHilfeText('Wähle **Speichern** und tippe `a|b`.')).toEqual([
      { text: 'Wähle ', art: 'text' },
      { text: 'Speichern', art: 'fett' },
      { text: ' und tippe ', art: 'text' },
      { text: 'a|b', art: 'eingabe' },
      { text: '.', art: 'text' },
    ]);
  });
});
