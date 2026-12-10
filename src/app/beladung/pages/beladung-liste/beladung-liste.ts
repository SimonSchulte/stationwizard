import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { StammdatenStoreService } from '../../../einsatz/services/stammdaten-store.service';
import { FahrzeugStoreService } from '../../../fahrzeuge/services/fahrzeug-store.service';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige } from '../../../kern/zustand/ladeanzeige';
import { Leerzustand } from '../../../kern/zustand/leerzustand';
import { Meldung } from '../../../kern/zustand/meldung';
import { GespeicherteBeladung } from '../../models/beladung.model';
import { BeladungStoreService } from '../../services/beladung-store.service';
import { BeladungZettelDienst } from '../../services/beladung-zettel-dienst';

/** Alle Beladungen mit Kennzahlen und Fahrzeugen; Einstieg in Editor und „Zettel erstellen“. */
@Component({
  selector: 'app-beladung-liste',
  imports: [
    Ladeanzeige,
    Leerzustand,
    MatButtonModule,
    MatIconModule,
    Meldung,
    RouterLink,
    Seitenkopf,
  ],
  templateUrl: './beladung-liste.html',
  styleUrl: './beladung-liste.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeladungListe {
  protected readonly store = inject(BeladungStoreService);
  private readonly fahrzeugStore = inject(FahrzeugStoreService);
  private readonly stammdaten = inject(StammdatenStoreService);
  private readonly zettel = inject(BeladungZettelDienst);

  /** Zeilen mit den Fahrzeugnamen; ein gelöschtes Fahrzeug fällt heraus. */
  protected readonly zeilen = computed(() => {
    const fahrzeuge = new Map(this.fahrzeugStore.fahrzeuge().map((f) => [f.id, f]));
    return [...this.store.beladungen()]
      .sort((a, b) => a.titel.localeCompare(b.titel, 'de'))
      .map((beladung) => ({
        beladung,
        fahrzeuge: beladung.fahrzeugIds
          .map((id) => fahrzeuge.get(id))
          .filter((f) => f !== undefined)
          .map((f) => f.funkrufname || f.kennzeichen || f.bezeichnung),
      }));
  });

  constructor() {
    void this.store.listeLaden();
    void this.fahrzeugStore.listeLaden();
    void this.stammdaten.laden();
  }

  protected erstellen(beladung: GespeicherteBeladung): void {
    const fahrzeuge = this.fahrzeugStore
      .fahrzeuge()
      .filter((f) => beladung.fahrzeugIds.includes(f.id));
    void this.zettel.erstellen(beladung, fahrzeuge);
  }
}
