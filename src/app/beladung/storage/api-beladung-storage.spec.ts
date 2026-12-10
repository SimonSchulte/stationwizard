import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';
import { LEERE_BELADUNG_INHALT } from '../models/beladung.model';
import { ApiBeladungStorage } from './api-beladung-storage';
import {
  BeladungFahrzeugVergebenFehler,
  BeladungKonfliktFehler,
  BeladungNameVergebenFehler,
} from './beladung-storage';

const ID = '00000000-0000-4000-8000-000000000401';
const beladung = {
  id: ID,
  titel: 'Typ',
  inhalt: structuredClone(LEERE_BELADUNG_INHALT),
  fahrzeugIds: [],
};
const gespeichert = {
  ...beladung,
  version: 1,
  wagen: 0,
  kisten: 0,
  geaendertAm: 'x',
  geaendertVon: 'y',
};

describe('ApiBeladungStorage', () => {
  const worker = { anfragen: vi.fn(), json: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: WorkerClient, useValue: worker }] });
  });

  it('filtert die Liste mit der Prüfung und puffert sie bis zum nächsten Schreiben', async () => {
    const storage = TestBed.inject(ApiBeladungStorage);
    worker.json.mockResolvedValue({ beladungen: [gespeichert, { kaputt: true }] });
    expect(await storage.ladeBeladungen()).toEqual([gespeichert]);
    await storage.ladeBeladungen();
    expect(worker.json).toHaveBeenCalledOnce();
    expect(worker.json.mock.calls[0][0]).toBe('/api/einsatzplanung/beladungen');

    worker.json.mockResolvedValue(gespeichert);
    await storage.speichereBeladung(beladung, null);
    worker.json.mockResolvedValue({ beladungen: [] });
    await storage.ladeBeladungen();
    expect(worker.json).toHaveBeenCalledTimes(3);
  });

  it('legt mit If-None-Match an und ändert mit If-Match', async () => {
    const storage = TestBed.inject(ApiBeladungStorage);
    worker.json.mockResolvedValue(gespeichert);
    await storage.speichereBeladung(beladung, null);
    const [pfadNeu, optionenNeu] = worker.json.mock.calls[0];
    expect(pfadNeu).toBe('/api/einsatzplanung/beladungen');
    expect(optionenNeu.method).toBe('POST');
    expect(optionenNeu.headers.get('If-None-Match')).toBe('*');

    await storage.speichereBeladung(beladung, 3);
    const [pfadAlt, optionenAlt] = worker.json.mock.calls[1];
    expect(pfadAlt).toBe(`/api/einsatzplanung/beladungen/${ID}`);
    expect(optionenAlt.method).toBe('PUT');
    expect(optionenAlt.headers.get('If-Match')).toBe('"3"');
    expect(optionenAlt.headers.has('If-None-Match')).toBe(false);
  });

  it('wirft bei einer ungültigen Antwort', async () => {
    worker.json.mockResolvedValue({ kaputt: true });
    await expect(
      TestBed.inject(ApiBeladungStorage).speichereBeladung(beladung, null),
    ).rejects.toThrow(/ungültige Beladung/);
  });

  it('übersetzt 412 und die festen Codes des Workers', async () => {
    const storage = TestBed.inject(ApiBeladungStorage);
    worker.json.mockRejectedValueOnce(new WorkerFehler('x', 412));
    await expect(storage.speichereBeladung(beladung, 1)).rejects.toBeInstanceOf(
      BeladungKonfliktFehler,
    );
    worker.json.mockRejectedValueOnce(new WorkerFehler('x', 409, 'EINSATZPLANUNG_NAME_VERGEBEN'));
    await expect(storage.speichereBeladung(beladung, 1)).rejects.toBeInstanceOf(
      BeladungNameVergebenFehler,
    );
    worker.json.mockRejectedValueOnce(
      new WorkerFehler('x', 409, 'EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN'),
    );
    await expect(storage.speichereBeladung(beladung, 1)).rejects.toBeInstanceOf(
      BeladungFahrzeugVergebenFehler,
    );
  });

  it('löscht mit If-Match und verwirft den Puffer', async () => {
    const storage = TestBed.inject(ApiBeladungStorage);
    worker.json.mockResolvedValue({ beladungen: [gespeichert] });
    await storage.ladeBeladungen();
    worker.anfragen.mockResolvedValue(new Response(null, { status: 204 }));
    await storage.loescheBeladung(ID, 2);
    const [pfad, optionen] = worker.anfragen.mock.calls[0];
    expect(pfad).toBe(`/api/einsatzplanung/beladungen/${ID}`);
    expect(optionen.method).toBe('DELETE');
    expect(optionen.headers.get('If-Match')).toBe('"2"');
    await storage.ladeBeladungen();
    expect(worker.json).toHaveBeenCalledTimes(2);
    worker.anfragen.mockRejectedValueOnce(new WorkerFehler('x', 412));
    await expect(storage.loescheBeladung(ID, 1)).rejects.toBeInstanceOf(BeladungKonfliktFehler);
  });
});
