import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiStammdatenStorage } from '../../einsatz/storage/api-stammdaten-storage';
import { InMemoryStammdatenStorage } from '../../einsatz/testing/in-memory-stammdaten-storage';
import { erzeugeTestArtikel, erzeugeTestKiste } from '../../einsatz/testing/stammdaten-testdaten';
import { MeldungsDienst } from '../../kern/zustand/meldungs-dienst';
import { ZettelAuswahl } from '../components/zettel-dialog/zettel-dialog';
import { BeladungInhalt } from '../models/beladung.model';
import { BeladungDruckDienst } from './beladung-druck';
import { BeladungZettelDienst } from './beladung-zettel-dienst';

describe('BeladungZettelDienst', () => {
  const teller = erzeugeTestArtikel({ name: 'Teller' });
  const kiste = erzeugeTestKiste({
    name: 'Geschirrkiste',
    inhalt: [{ artikelId: teller.id, menge: 4, bemerkung: '' }],
  });
  const inhalt: BeladungInhalt = {
    ladeflaeche: { spalten: 1, zeilen: 1 },
    faecher: [],
    wagen: [
      {
        id: 'a0000000-0000-4000-8000-000000000001',
        name: 'Küche',
        untertitel: '',
        material: [],
        platz: { zeile: 1, spalte: 1, laenge: 1, breite: 1 },
        kisten: [{ kisteId: kiste.id, anzahl: 2 }],
      },
    ],
  };
  let auswahl: ZettelAuswahl | undefined;
  let druck: { drucken: ReturnType<typeof vi.fn> };
  let meldungen: { info: ReturnType<typeof vi.fn>; fehler: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auswahl = {
      stand: '2026-12-01',
      fahrzeug: { id: 'f', funkrufname: 'GW 1', kennzeichen: 'XY-1' },
      arten: { lkw: true, wagen: true, kisten: true, faecher: true },
      wagenIds: null,
    };
    const stammdaten = new InMemoryStammdatenStorage();
    stammdaten._vorbelegen([], [teller], [kiste]);
    druck = { drucken: vi.fn().mockResolvedValue(true) };
    meldungen = { info: vi.fn(), fehler: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(auswahl) }) } },
        { provide: ApiStammdatenStorage, useValue: stammdaten },
        { provide: BeladungDruckDienst, useValue: druck },
        { provide: MeldungsDienst, useValue: meldungen },
      ],
    });
  });

  it('leitet die Zettel aus Beladung und Stammdaten ab und druckt sie', async () => {
    await TestBed.inject(BeladungZettelDienst).erstellen({ titel: 'Typ', inhalt }, []);
    expect(druck.drucken).toHaveBeenCalledOnce();
    const [zettel, titel] = druck.drucken.mock.calls[0];
    expect(titel).toBe('Typ');
    expect(zettel.map((z: { art: string }) => z.art)).toEqual(['lkw', 'wagen', 'kiste', 'kiste']);
    expect(zettel[0].fahrzeug).toBe('Funkrufname GW 1, Kennzeichen XY-1');
    expect(zettel[2]).toMatchObject({
      titel: 'Geschirrkiste',
      zeilen: ['4× Teller'],
      stand: '2026-12-01',
    });
  });

  it('druckt nichts, wenn der Dialog abgebrochen wird', async () => {
    auswahl = undefined;
    await TestBed.inject(BeladungZettelDienst).erstellen({ titel: 'Typ', inhalt }, []);
    expect(druck.drucken).not.toHaveBeenCalled();
  });

  it('meldet Hinweis ohne Zettel und Fehler beim Drucken', async () => {
    druck.drucken.mockResolvedValueOnce(false);
    await TestBed.inject(BeladungZettelDienst).erstellen({ titel: 'Typ', inhalt }, []);
    expect(meldungen.info).toHaveBeenCalledWith('Mit dieser Auswahl gibt es nichts zu drucken.');
    druck.drucken.mockRejectedValueOnce(new Error('kaputt'));
    await TestBed.inject(BeladungZettelDienst).erstellen({ titel: 'Typ', inhalt }, []);
    expect(meldungen.fehler).toHaveBeenCalledWith('Die Zettel konnten nicht erstellt werden.');
  });
});
