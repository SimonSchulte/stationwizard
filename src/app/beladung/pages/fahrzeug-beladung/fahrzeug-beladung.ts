import { toSignal } from '@angular/core/rxjs-interop';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { StammdatenStoreService } from '../../../einsatz/services/stammdaten-store.service';
import { FahrzeugStoreService } from '../../../fahrzeuge/services/fahrzeug-store.service';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige } from '../../../kern/zustand/ladeanzeige';
import { Leerzustand } from '../../../kern/zustand/leerzustand';
import { Meldung } from '../../../kern/zustand/meldung';
import { LadeflaechenPlan } from '../../components/ladeflaechen-plan/ladeflaechen-plan';
import { BeladungStoreService } from '../../services/beladung-store.service';
import { BeladungZettelDienst } from '../../services/beladung-zettel-dienst';

/**
 * Beladung eines Fahrzeugs: zeigt die zugeordnete Beladung (Ladefläche, Wagen), erzeugt die Zettel und
 * führt in den Editor. Das Fahrzeugmodul verweist per Route hierher, ohne dieses Modul zu importieren.
 */
@Component({
  selector: 'app-fahrzeug-beladung',
  imports: [
    Ladeanzeige,
    LadeflaechenPlan,
    Leerzustand,
    MatButtonModule,
    MatIconModule,
    Meldung,
    RouterLink,
    Seitenkopf,
  ],
  templateUrl: './fahrzeug-beladung.html',
  styleUrl: './fahrzeug-beladung.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FahrzeugBeladung {
  protected readonly store = inject(BeladungStoreService);
  private readonly fahrzeugStore = inject(FahrzeugStoreService);
  private readonly stammdaten = inject(StammdatenStoreService);
  private readonly zettel = inject(BeladungZettelDienst);
  private readonly route = inject(ActivatedRoute);

  protected readonly fahrzeugId = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? '',
    },
  );
  protected readonly fahrzeug = computed(
    () => this.fahrzeugStore.fahrzeuge().find((f) => f.id === this.fahrzeugId()) ?? null,
  );
  protected readonly beladung = computed(() => this.store.beladungFuerFahrzeug(this.fahrzeugId()));
  protected readonly kopfTitel = computed(() => {
    const f = this.fahrzeug();
    return f ? `Beladung ${f.funkrufname || f.bezeichnung}` : 'Beladung';
  });

  constructor() {
    void this.store.listeLaden();
    void this.fahrzeugStore.listeLaden();
    void this.stammdaten.laden();
  }

  protected erstellen(): void {
    const beladung = this.beladung();
    const fahrzeug = this.fahrzeug();
    if (beladung && fahrzeug) void this.zettel.erstellen(beladung, [fahrzeug], fahrzeug.id);
  }
}
