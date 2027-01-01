import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FuhrparkUebersicht } from '../../components/fuhrpark-uebersicht/fuhrpark-uebersicht';
import { FahrzeugStoreService } from '../../services/fahrzeug-store.service';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Leerzustand, Meldung } from '../../../kern/zustand/zustand';

/**
 * Fuhrpark-Dashboard: die Fahrzeugseite selbst, ohne Tab-Umwege. Kilometer-
 * und Wartungsdaten stehen gemeinsam im Master/Detail (`FuhrparkUebersicht`).
 * Die Fahrzeugliste und die Kilometerübersicht (Bericht über alle Fahrzeuge samt Versand) haben
 * eigene Routen; `WartungenListe` ist derzeit nirgends eingebunden.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-fahrzeug-dashboard',
  imports: [
    Leerzustand,
    Meldung,
    Ladeanzeige,
    Seitenkopf,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    FuhrparkUebersicht,
  ],
  templateUrl: './fahrzeug-dashboard.html',
  styleUrl: './fahrzeug-dashboard.less',
})
export class FahrzeugDashboard implements OnInit {
  private readonly store = inject(FahrzeugStoreService);
  private readonly router = inject(Router);

  readonly fahrzeuge = this.store.fahrzeuge;
  readonly listeLaedt = this.store.listeLaedt;
  readonly listeFehler = this.store.listeFehler;

  ngOnInit(): void {
    void this.store.listeLaden();
  }

  neuesFahrzeug(): void {
    this.store.neuesFahrzeugBeginnen();
    void this.router.navigate(['/fahrzeuge/neu']);
  }
}
