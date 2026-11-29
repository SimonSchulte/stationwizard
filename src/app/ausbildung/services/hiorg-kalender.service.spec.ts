import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';
import { HiorgKalenderService } from './hiorg-kalender.service';

const ANTWORT = {
  status: 'OK',
  eintraege: [
    {
      sortdate: Date.UTC(2026, 4, 4, 16, 0, 0) / 1000,
      enddate: Date.UTC(2026, 4, 4, 20, 0, 0) / 1000,
      verbez: 'Erfundene Ausbildung Verpflegung',
      typ: 'termin',
      id: 1000001,
      url: 'https://www.hiorg-server.de/formulare.php?ri=1000001',
    },
  ],
};

const json = vi.fn<WorkerClient['json']>();
let dienst: HiorgKalenderService;

beforeEach(() => {
  json.mockReset();
  json.mockResolvedValue(ANTWORT);
  TestBed.configureTestingModule({
    providers: [{ provide: WorkerClient, useValue: { json } }],
  });
  dienst = TestBed.inject(HiorgKalenderService);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('HiOrg-Kalenderdienst', () => {
  it('lädt die Einträge über den Worker', async () => {
    await dienst.lade();

    expect(json).toHaveBeenCalledWith('/api/hiorg/kalender');
    expect(dienst.zustand()).toBe('geladen');
    expect(dienst.eintraege()).toHaveLength(1);
    expect(dienst.eintraege()[0]?.name).toBe('Erfundene Ausbildung Verpflegung');
  });

  it('lädt nicht erneut, solange kein neuer Stand verlangt wird', async () => {
    await dienst.lade();
    await dienst.lade();

    expect(json).toHaveBeenCalledTimes(1);
  });

  it('lädt auf ausdrückliche Anforderung neu', async () => {
    await dienst.lade();
    await dienst.lade({ erzwingen: true });

    expect(json).toHaveBeenCalledTimes(2);
  });

  it('übergibt den angeschauten Monat als Anfrageparameter', async () => {
    await dienst.lade({ monat: '2026-03' });

    expect(json).toHaveBeenCalledWith('/api/hiorg/kalender?monat=2026-03');
  });

  it('lädt erneut, wenn sich der angeschaute Monat ändert, auch ohne erzwingen', async () => {
    await dienst.lade({ monat: '2026-03' });
    await dienst.lade({ monat: '2026-04' });

    expect(json).toHaveBeenCalledTimes(2);
    expect(json).toHaveBeenLastCalledWith('/api/hiorg/kalender?monat=2026-04');
  });

  it('bündelt gleichzeitige Aufrufe zu einem Abruf', async () => {
    await Promise.all([dienst.lade(), dienst.lade()]);

    expect(json).toHaveBeenCalledTimes(1);
  });

  it('behandelt einen noch nicht eingerichteten Feed als Hinweis, nicht als Fehler', async () => {
    json.mockRejectedValue(new WorkerFehler('Noch nicht eingerichtet.', 503));

    await dienst.lade();

    expect(dienst.zustand()).toBe('nicht-konfiguriert');
    expect(dienst.fehler()).toBe('');
    expect(dienst.eintraege()).toEqual([]);
  });

  it('meldet einen Abruffehler, ohne zu werfen', async () => {
    json.mockRejectedValue(new WorkerFehler('Nicht erreichbar. [HIORG_KALENDER_ZEITLIMIT]', 504));

    await expect(dienst.lade()).resolves.toBeUndefined();
    expect(dienst.zustand()).toBe('fehler');
    expect(dienst.fehler()).toContain('HIORG_KALENDER_ZEITLIMIT');
    expect(dienst.eintraege()).toEqual([]);
  });

  it('speichert keine Feed-Inhalte im Browser', async () => {
    const schreiben = vi.spyOn(Storage.prototype, 'setItem');

    await dienst.lade();

    expect(schreiben).not.toHaveBeenCalled();
  });
});

describe('HiOrg-Kalenderdienst: Jahresabruf', () => {
  it('ruft für ein künftiges Jahr nur das Fenster bis Dezember ab', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    try {
      await dienst.ladeJahr(2027);

      expect(json).toHaveBeenCalledTimes(1);
      expect(json).toHaveBeenCalledWith('/api/hiorg/kalender?monat=2027-12');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ruft im laufenden Jahr beide Richtungen ab und führt gleiche Einträge zusammen', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    try {
      await dienst.ladeJahr(2026);

      expect(json).toHaveBeenCalledTimes(2);
      expect(json).toHaveBeenCalledWith('/api/hiorg/kalender?monat=2026-12');
      expect(json).toHaveBeenCalledWith('/api/hiorg/kalender?monat=2026-01');
      expect(dienst.eintraege()).toHaveLength(1);
      expect(dienst.zustand()).toBe('geladen');
    } finally {
      vi.useRealTimers();
    }
  });

  it('lädt dasselbe Jahr nicht erneut, ein anderes aber schon', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    try {
      await dienst.ladeJahr(2027);
      await dienst.ladeJahr(2027);
      expect(json).toHaveBeenCalledTimes(1);

      await dienst.ladeJahr(2028);
      expect(json).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
