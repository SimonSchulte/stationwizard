import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryStammdatenStorage } from '../../../einsatz/testing/in-memory-stammdaten-storage';
import { erzeugeTestKiste } from '../../../einsatz/testing/stammdaten-testdaten';
import { ApiStammdatenStorage } from '../../../einsatz/storage/api-stammdaten-storage';
import { ApiFahrzeugStorage } from '../../../fahrzeuge/storage/api-fahrzeug-storage';
import { erzeugeTestfahrzeug } from '../../../fahrzeuge/testing/fahrzeug-testdaten';
import { InMemoryFahrzeugStorage } from '../../../fahrzeuge/testing/in-memory-fahrzeug-storage';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { MeldungsDienst } from '../../../kern/zustand/meldungs-dienst';
import { BeladungInhalt } from '../../models/beladung.model';
import { wagenPlatzSetzen } from '../../services/beladung-bearbeiten';
import { BeladungStoreService } from '../../services/beladung-store.service';
import { BeladungZettelDienst } from '../../services/beladung-zettel-dienst';
import { ApiBeladungStorage } from '../../storage/api-beladung-storage';
import { InMemoryBeladungStorage } from '../../testing/in-memory-beladung-storage';
import { BeladungEditor } from './beladung-editor';

describe('BeladungEditor', () => {
  let beladungen: InMemoryBeladungStorage;
  let zettel: { erstellen: ReturnType<typeof vi.fn> };
  let meldungen: Record<string, ReturnType<typeof vi.fn>>;
  const geschirr = erzeugeTestKiste({ name: 'Geschirrkiste' });
  const fahrzeug = erzeugeTestfahrzeug({ funkrufname: 'GW Tech 01' });

  beforeEach(() => {
    beladungen = new InMemoryBeladungStorage();
    const stammdaten = new InMemoryStammdatenStorage();
    stammdaten._vorbelegen([], [], [geschirr]);
    const fahrzeuge = new InMemoryFahrzeugStorage();
    void fahrzeuge.speichereFahrzeug(fahrzeug, null);
    zettel = { erstellen: vi.fn().mockResolvedValue(undefined) };
    const stumm = () => ({ schliessen: () => undefined });
    meldungen = {
      fehler: vi.fn(stumm),
      warnung: vi.fn(stumm),
      info: vi.fn(stumm),
      erfolg: vi.fn(stumm),
      zeige: vi.fn(stumm),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'beladung', pathMatch: 'full', children: [] },
          { path: 'beladung/:id', component: BeladungEditor },
        ]),
        { provide: ApiBeladungStorage, useValue: beladungen },
        { provide: ApiStammdatenStorage, useValue: stammdaten },
        { provide: ApiFahrzeugStorage, useValue: fahrzeuge },
        { provide: MeldungsDienst, useValue: meldungen },
        { provide: BeladungZettelDienst, useValue: zettel },
        { provide: DialogDienst, useValue: { bestaetigen: vi.fn().mockResolvedValue(true) } },
      ],
    });
  });

  async function oeffne(url: string) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, BeladungEditor);
    for (let i = 0; i < 3; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }
    return { harness, element: harness.routeNativeElement as HTMLElement };
  }

  const knopf = (element: HTMLElement, text: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent?.includes(text));

  async function fertig(harness: RouterTestingHarness) {
    await harness.fixture.whenStable();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('beginnt neu ohne Wagen, legt Wagen an und speichert mit Anlage', async () => {
    const { harness, element } = await oeffne('/beladung/neu');
    expect(element.textContent).toContain('Noch kein Wagen');
    expect(knopf(element, 'Speichern')!.disabled).toBe(true);

    const titel = element.querySelector<HTMLInputElement>('input[placeholder^="z. B."]')!;
    titel.value = '72 GW BT02';
    titel.dispatchEvent(new Event('input'));
    const wagenName = element.querySelector<HTMLInputElement>('app-wagen-liste input')!;
    wagenName.value = 'Küche';
    wagenName.dispatchEvent(new Event('input'));
    element.querySelector('app-wagen-liste form')!.dispatchEvent(new Event('submit'));
    await fertig(harness);
    expect(element.querySelector('app-wagen-editor')).not.toBeNull();
    expect(element.textContent).toContain('ohne Platz im LKW');
    expect(knopf(element, 'Speichern')!.disabled).toBe(false);
    expect(knopf(element, 'Zettel erstellen')!.disabled).toBe(true); // erst nach dem Speichern

    knopf(element, 'Speichern')!.click();
    await fertig(harness);
    expect(beladungen.zeilen.size).toBe(1);
    const gespeichert = [...beladungen.zeilen.values()][0];
    expect(gespeichert).toMatchObject({ titel: '72 GW BT02', wagen: 1, version: 1 });
    expect(meldungen['erfolg']).toHaveBeenCalledWith('Beladung gespeichert.');
    expect(TestBed.inject(Router).url).toBe(`/beladung/${gespeichert.id}`);
    expect(knopf(element, 'Zettel erstellen')!.disabled).toBe(false);
  });

  async function mitZweiWagen() {
    const inhalt: BeladungInhalt = {
      ladeflaeche: { spalten: 2, zeilen: 3 },
      faecher: [],
      wagen: [
        {
          id: 'a0000000-0000-4000-8000-000000000001',
          name: 'Küche',
          untertitel: '',
          material: [],
          platz: { zeile: 1, spalte: 1, laenge: 1, breite: 1 },
          kisten: [{ kisteId: geschirr.id, anzahl: 2 }],
        },
        {
          id: 'a0000000-0000-4000-8000-000000000002',
          name: 'Zelt',
          untertitel: '',
          material: [],
          platz: { zeile: 1, spalte: 2, laenge: 1, breite: 1 },
          kisten: [],
        },
      ],
    };
    const gespeichert = await beladungen.speichereBeladung(
      {
        id: 'b0000000-0000-4000-8000-000000000001',
        titel: 'Typ',
        inhalt,
        fahrzeugIds: [fahrzeug.id],
      },
      null,
    );
    return gespeichert;
  }

  it('öffnet eine gespeicherte Beladung, zeigt Wagen und Kisten und druckt den gespeicherten Stand', async () => {
    const gespeichert = await mitZweiWagen();
    const { harness, element } = await oeffne(`/beladung/${gespeichert.id}`);
    expect(element.querySelectorAll('app-wagen-liste .zeile')).toHaveLength(2);
    expect(element.querySelector('.kistenname')?.textContent).toContain('Geschirrkiste');
    expect(knopf(element, 'Speichern')!.disabled).toBe(true);

    knopf(element, 'Zettel erstellen')!.click();
    await fertig(harness);
    expect(zettel.erstellen).toHaveBeenCalledOnce();
    const [beladung, fahrzeuge] = zettel.erstellen.mock.calls[0];
    expect(beladung.titel).toBe('Typ');
    expect(fahrzeuge.map((f: { funkrufname: string }) => f.funkrufname)).toEqual(['GW Tech 01']);
  });

  it('sperrt Speichern und Drucken bei überschneidenden Wagen und nach einer ungespeicherten Änderung', async () => {
    const gespeichert = await mitZweiWagen();
    const { harness, element } = await oeffne(`/beladung/${gespeichert.id}`);
    const store = TestBed.inject(BeladungStoreService);

    store.titelSetzen('Typ neu');
    await fertig(harness);
    expect(knopf(element, 'Speichern')!.disabled).toBe(false);
    expect(knopf(element, 'Zettel erstellen')!.disabled).toBe(true);

    store.aendern(
      wagenPlatzSetzen(store.inhalt()!, store.inhalt()!.wagen[1].id, {
        zeile: 1,
        spalte: 1,
        laenge: 1,
        breite: 1,
      }),
    );
    await fertig(harness);
    expect(store.ueberschneidungen()).toHaveLength(1);
    expect(knopf(element, 'Speichern')!.disabled).toBe(true);
    expect(element.querySelectorAll('.feld.ueberschneidung')).toHaveLength(2);
  });

  it('meldet eine unbekannte Beladung', async () => {
    const { element } = await oeffne('/beladung/c0000000-0000-4000-8000-000000000009');
    expect(element.textContent).toContain('Beladung nicht gefunden');
  });
});
