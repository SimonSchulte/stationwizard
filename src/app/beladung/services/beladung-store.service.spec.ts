import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryBeladungStorage } from '../testing/in-memory-beladung-storage';
import { ApiBeladungStorage } from '../storage/api-beladung-storage';
import { kisteHinzufuegen, wagenHinzufuegen, wagenPlatzSetzen } from './beladung-bearbeiten';
import { BeladungStoreService } from './beladung-store.service';

const KISTE = '00000000-0000-4000-8000-000000000101';
const FAHRZEUG_1 = '00000000-0000-4000-8000-000000000201';
const FAHRZEUG_2 = '00000000-0000-4000-8000-000000000202';

describe('BeladungStoreService', () => {
  let speicher: InMemoryBeladungStorage;
  let store: BeladungStoreService;

  beforeEach(() => {
    speicher = new InMemoryBeladungStorage();
    TestBed.configureTestingModule({
      providers: [{ provide: ApiBeladungStorage, useValue: speicher }],
    });
    store = TestBed.inject(BeladungStoreService);
  });

  async function neueBeladungSpeichern(titel = '72 GW BT02') {
    await store.oeffne('neu');
    store.titelSetzen(titel);
    store.aendern(wagenHinzufuegen(store.inhalt()!, 'Küche'));
    expect(await store.speichern()).toBe(true);
    return store.entwurf()!.id;
  }

  it('beginnt mit einer leeren, ungespeicherten Beladung', async () => {
    await store.oeffne('neu');
    expect(store.istNeu()).toBe(true);
    expect(store.geaendert()).toBe(false);
    expect(store.speicherbar()).toBe(false);
  });

  it('merkt Änderungen, macht sie rückgängig und speichert mit Anlage und Version', async () => {
    await store.oeffne('neu');
    store.titelSetzen('  72 GW BT02 ');
    store.aendern(wagenHinzufuegen(store.inhalt()!, 'Küche'));
    expect(store.geaendert()).toBe(true);
    expect(store.kannRueckgaengig()).toBe(true);
    store.rueckgaengig();
    expect(store.inhalt()!.wagen).toHaveLength(0);
    store.aendern(wagenHinzufuegen(store.inhalt()!, 'Küche'));

    expect(await store.speichern()).toBe(true);
    expect(store.version()).toBe(1);
    expect(store.istNeu()).toBe(false);
    expect(store.geaendert()).toBe(false);
    expect(speicher.zeilen.get(store.entwurf()!.id)!.titel).toBe('72 GW BT02');

    store.aendern(wagenHinzufuegen(store.inhalt()!, 'Zelt'));
    expect(await store.speichern()).toBe(true);
    expect(store.version()).toBe(2);
    expect(speicher.schreibAufrufe).toBe(2);
  });

  it('sperrt das Speichern ohne Namen und bei überschneidenden Wagen', async () => {
    await store.oeffne('neu');
    expect(await store.speichern()).toBe(false);
    expect(store.speicherFehler()).toMatch(/Namen/);

    store.titelSetzen('Typ');
    let inhalt = wagenHinzufuegen(wagenHinzufuegen(store.inhalt()!, 'A'), 'B');
    const [a, b] = inhalt.wagen.map((w) => w.id);
    inhalt = wagenPlatzSetzen(inhalt, a, { zeile: 1, spalte: 1, laenge: 1, breite: 1 });
    inhalt = wagenPlatzSetzen(inhalt, b, { zeile: 1, spalte: 1, laenge: 1, breite: 1 });
    store.aendern(inhalt);
    expect(store.ueberschneidungen()).toHaveLength(1);
    expect(store.speicherbar()).toBe(false);
    expect(await store.speichern()).toBe(false);
    expect(speicher.schreibAufrufe).toBe(0);
  });

  it('bewahrt den Entwurf bei einem Konflikt und lädt den Stand auf Wunsch neu', async () => {
    const id = await neueBeladungSpeichern();
    // Jemand anderes speichert dazwischen.
    const fremd = structuredClone(speicher.zeilen.get(id)!);
    fremd.titel = 'Fremd geändert';
    await speicher.speichereBeladung(fremd, 1);

    store.titelSetzen('Mein Stand');
    expect(await store.speichern()).toBe(false);
    expect(store.konflikt()).toBe(true);
    expect(store.entwurf()!.titel).toBe('Mein Stand');

    await store.neuLaden();
    expect(store.konflikt()).toBe(false);
    expect(store.entwurf()!.titel).toBe('Fremd geändert');
    expect(store.version()).toBe(2);
  });

  it('meldet vergebenen Namen und vergebenes Fahrzeug als Fehler, nicht als Konflikt', async () => {
    await neueBeladungSpeichern('Typ A');
    store.fahrzeugeSetzen([FAHRZEUG_1]);
    await store.speichern();

    await store.oeffne('neu');
    store.titelSetzen('typ a');
    expect(await store.speichern()).toBe(false);
    expect(store.konflikt()).toBe(false);
    expect(store.speicherFehler()).toMatch(/gibt es schon/);

    store.titelSetzen('Typ B');
    store.fahrzeugeSetzen([FAHRZEUG_1, FAHRZEUG_2]);
    expect(await store.speichern()).toBe(false);
    expect(store.speicherFehler()).toMatch(/Fahrzeug/);
  });

  it('öffnet eine gespeicherte Beladung, meldet unbekannte und löscht mit Version', async () => {
    const id = await neueBeladungSpeichern();
    await store.oeffne('00000000-0000-4000-8000-000000000999');
    expect(store.nichtGefunden()).toBe(true);

    await store.oeffne(id);
    expect(store.nichtGefunden()).toBe(false);
    expect(store.entwurf()!.titel).toBe('72 GW BT02');
    expect(store.beladungFuerFahrzeug(FAHRZEUG_1)).toBeNull();

    expect(await store.loeschen()).toBe(true);
    expect(speicher.zeilen.size).toBe(0);
    expect(store.entwurf()).toBeNull();
  });

  it('löschen einer ungespeicherten Beladung ist wirkungslos', async () => {
    await store.oeffne('neu');
    expect(await store.loeschen()).toBe(false);
  });

  it('ändert Fahrzeuge und Kisten und kennt die Zuordnung nach dem Speichern', async () => {
    await store.oeffne('neu');
    store.titelSetzen('Typ');
    let inhalt = wagenHinzufuegen(store.inhalt()!, 'Küche');
    inhalt = kisteHinzufuegen(inhalt, inhalt.wagen[0].id, KISTE);
    store.aendern(inhalt);
    store.fahrzeugeSetzen([FAHRZEUG_1, FAHRZEUG_1]);
    expect(store.entwurf()!.fahrzeugIds).toEqual([FAHRZEUG_1]);
    expect(await store.speichern()).toBe(true);
    expect(store.beladungFuerFahrzeug(FAHRZEUG_1)?.titel).toBe('Typ');
  });
});
