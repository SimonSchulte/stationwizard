import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { StammdatenStoreService } from '../../einsatz/services/stammdaten-store.service';
import { MeldungsDienst } from '../../kern/zustand/meldungs-dienst';
import {
  FahrzeugKurz,
  ZettelAuswahl,
  ZettelDialog,
  ZettelDialogDaten,
} from '../components/zettel-dialog/zettel-dialog';
import { Beladung } from '../models/beladung.model';
import { BeladungDruckDienst } from './beladung-druck';
import { leiteZettelAb, ZettelDaten } from './beladung-zettel';

/**
 * „Zettel erstellen“: fragt Stand, Fahrzeug und Zettelarten ab, leitet die Zettel aus der gespeicherten
 * Beladung und den Kisten-Stammdaten ab und druckt sie. Gedruckt wird nie ein ungespeicherter Entwurf;
 * die Aufrufer übergeben die gespeicherte Beladung.
 */
@Injectable({ providedIn: 'root' })
export class BeladungZettelDienst {
  private readonly dialog = inject(MatDialog);
  private readonly stammdaten = inject(StammdatenStoreService);
  private readonly druck = inject(BeladungDruckDienst);
  private readonly meldungen = inject(MeldungsDienst);

  async erstellen(
    beladung: Pick<Beladung, 'titel' | 'inhalt'>,
    fahrzeuge: readonly FahrzeugKurz[],
    fahrzeugId: string | null = null,
  ): Promise<void> {
    const referenz = this.dialog.open<ZettelDialog, ZettelDialogDaten, ZettelAuswahl | undefined>(
      ZettelDialog,
      { data: { titel: beladung.titel, inhalt: beladung.inhalt, fahrzeuge, fahrzeugId } },
    );
    const auswahl = await firstValueFrom(referenz.afterClosed());
    if (!auswahl) return;
    try {
      if (this.stammdaten.kisten().length === 0) await this.stammdaten.laden();
      const zettel = leiteZettelAb(beladung, this.zettelDaten(), {
        stand: auswahl.stand,
        fahrzeug: auswahl.fahrzeug,
        arten: auswahl.arten,
        wagenIds: auswahl.wagenIds,
      });
      if (!(await this.druck.drucken(zettel, beladung.titel))) {
        this.meldungen.info('Mit dieser Auswahl gibt es nichts zu drucken.');
      }
    } catch {
      this.meldungen.fehler('Die Zettel konnten nicht erstellt werden.');
    }
  }

  private zettelDaten(): ZettelDaten {
    return {
      artikel: new Map(this.stammdaten.artikel().map((a) => [a.id, a])),
      lager: new Map(this.stammdaten.lager().map((l) => [l.id, l])),
      kisten: new Map(this.stammdaten.kisten().map((k) => [k.id, k])),
    };
  }
}
