import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { erzeugeTestablesung } from '../testing/fahrzeug-testdaten';
import { ApiFahrzeugStorage } from '../storage/api-fahrzeug-storage';
import { AblesungStoreService } from './ablesung-store.service';

describe('AblesungStoreService', () => {
  const storage = { ladeAblesungen: vi.fn(), ergaenzeAblesung: vi.fn(), loescheAblesung: vi.fn() };
  let service: AblesungStoreService;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [{ provide: ApiFahrzeugStorage, useValue: storage }],
    });
    service = TestBed.inject(AblesungStoreService);
  });

  it('lädt Ablesungen sortiert nach Datum und meldet Fehler statt zu werfen', async () => {
    const neu = erzeugeTestablesung({ abgelesenAm: '2026-06-01', stand: 200 });
    const alt = erzeugeTestablesung({ abgelesenAm: '2026-01-01', stand: 100 });
    storage.ladeAblesungen.mockResolvedValue([neu, alt]);
    await service.laden('f1');
    expect(service.ablesungen().map((a) => a.abgelesenAm)).toEqual(['2026-01-01', '2026-06-01']);
    expect(service.letzteAblesung()?.stand).toBe(200);

    storage.ladeAblesungen.mockRejectedValue(new Error('kaputt'));
    await service.laden('f1');
    expect(service.fehler()).toBe('kaputt');
    expect(service.ablesungen()).toHaveLength(2);

    // Bei einem anderen Fahrzeug bleiben keine fremden Ablesungen stehen.
    await service.laden('f2');
    expect(service.ablesungen()).toEqual([]);
  });

  it('hängt eine neue Ablesung an und hält die Liste sortiert', async () => {
    const eingabe = {
      fahrzeugId: 'f1',
      abgelesenAm: '2026-03-01',
      stand: 150,
      quelle: 'qr' as const,
      korrigiert: null,
      bemerkung: '',
    };
    storage.ergaenzeAblesung.mockResolvedValue(erzeugeTestablesung({ ...eingabe, id: 'neu' }));
    const erfolg = await service.erfassen(eingabe);
    expect(erfolg).toBe(true);
    expect(service.ablesungen()).toHaveLength(1);
    expect(service.erfassungsFehler()).toBe('');
  });

  it('legt bei einem zweiten Tipp während des Speicherns nichts doppelt an', async () => {
    const eingabe = {
      fahrzeugId: 'f1',
      abgelesenAm: '2026-03-01',
      stand: 150,
      quelle: 'formular' as const,
      korrigiert: null,
      bemerkung: '',
    };
    storage.ergaenzeAblesung.mockResolvedValue(erzeugeTestablesung({ ...eingabe, id: 'neu' }));
    const ergebnisse = await Promise.all([service.erfassen(eingabe), service.erfassen(eingabe)]);
    expect(ergebnisse).toEqual([true, false]);
    expect(storage.ergaenzeAblesung).toHaveBeenCalledOnce();
  });

  it('meldet einen Fehler bei der Erfassung, statt zu werfen', async () => {
    storage.ergaenzeAblesung.mockRejectedValue(new Error('Server nicht erreichbar'));
    const erfolg = await service.erfassen({
      fahrzeugId: 'f1',
      abgelesenAm: '2026-03-01',
      stand: 150,
      quelle: 'formular',
      korrigiert: null,
      bemerkung: '',
    });
    expect(erfolg).toBe(false);
    expect(service.erfassungsFehler()).toBe('Server nicht erreichbar');
  });

  it('löscht eine Ablesung aus der lokalen Liste', async () => {
    const eingabe = {
      fahrzeugId: 'f1',
      abgelesenAm: '2026-03-01',
      stand: 150,
      quelle: 'qr' as const,
      korrigiert: null,
      bemerkung: '',
    };
    storage.ergaenzeAblesung.mockResolvedValue(
      erzeugeTestablesung({ ...eingabe, id: 'zu-loeschen' }),
    );
    await service.erfassen(eingabe);
    expect(service.ablesungen()).toHaveLength(1);

    storage.loescheAblesung.mockResolvedValue(undefined);
    const erfolg = await service.loeschen('f1', 'zu-loeschen');
    expect(erfolg).toBe(true);
    expect(storage.loescheAblesung).toHaveBeenCalledWith('f1', 'zu-loeschen');
    expect(service.ablesungen()).toHaveLength(0);
  });

  it('meldet einen Fehler beim Löschen, statt zu werfen', async () => {
    storage.loescheAblesung.mockRejectedValue(new Error('Bereits korrigiert'));
    const erfolg = await service.loeschen('f1', 'x');
    expect(erfolg).toBe(false);
    expect(service.loeschFehler()).toBe('Bereits korrigiert');
  });
});
