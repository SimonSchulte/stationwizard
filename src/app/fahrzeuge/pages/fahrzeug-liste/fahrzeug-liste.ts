import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EIGENTUEMER_LABEL } from '../../services/eigentuemer-label';
import { Eigentuemer } from '../../models/fahrzeug.model';
import { FahrzeugStoreService } from '../../services/fahrzeug-store.service';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Leerzustand, Meldung } from '../../../kern/zustand/zustand';
import { Suchfeld } from '../../../kern/suchfeld/suchfeld';
import { FahrzeugZeile, type FahrzeugZweck } from '../../components/fahrzeug-zeile/fahrzeug-zeile';
import type { HilfeZiel } from '../../../kern/hilfe/hilfe-ziel';

const TITEL: Record<FahrzeugZweck, string> = {
  akte: 'Fahrzeuge',
  kilometer: 'Kilometer: Fahrzeug wählen',
  schaden: 'Schaden: Fahrzeug wählen',
};

const HILFE: Record<FahrzeugZweck, HilfeZiel> = {
  akte: 'fahrzeuge',
  kilometer: 'kilometer-erfassen',
  schaden: 'schadensmeldung',
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-fahrzeug-liste',
  imports: [
    FahrzeugZeile,
    Suchfeld,
    Leerzustand,
    Meldung,
    Ladeanzeige,
    Seitenkopf,
    KeyValuePipe,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './fahrzeug-liste.html',
  styleUrl: './fahrzeug-liste.less',
})
export class FahrzeugListe implements OnInit {
  private readonly store = inject(FahrzeugStoreService);
  private readonly router = inject(Router);

  /**
   * Eingebettet als Tab im Fuhrpark-Dashboard: eigene Kopfleiste entfällt
   * (das Dashboard hat schon eine), und die Liste lädt nicht erneut, weil
   * das Dashboard `store.fahrzeuge()` bereits gefüllt hat.
   */
  readonly eingebettet = input(false);

  /**
   * Adressparameter `?zweck=kilometer|schaden` der Schnellaktionen auf der Startseite: Die Liste
   * dient dann nur zur Auswahl, ein Tipp führt direkt zur Erfassung.
   */
  private readonly zweck = toSignal(
    inject(ActivatedRoute, { optional: true })?.queryParamMap.pipe(
      map((parameter) => parameter.get('zweck')),
    ) ?? of(null),
    { initialValue: null },
  );
  readonly zweckGewaehlt = computed<FahrzeugZweck>(() => {
    const zweck = this.zweck();
    return zweck === 'kilometer' || zweck === 'schaden' ? zweck : 'akte';
  });
  readonly titel = computed(() => TITEL[this.zweckGewaehlt()]);

  readonly hilfeZiel = computed(() => HILFE[this.zweckGewaehlt()]);

  readonly EIGENTUEMER_LABEL = EIGENTUEMER_LABEL;
  readonly laedt = this.store.listeLaedt;
  readonly fehler = this.store.listeFehler;

  readonly suche = signal('');
  readonly eigentuemerFilter = signal<Eigentuemer | 'alle'>('alle');

  readonly gefiltert = computed(() => {
    const suchtext = this.suche().trim().toLowerCase();
    const filter = this.eigentuemerFilter();
    return this.store
      .fahrzeuge()
      .filter((f) => filter === 'alle' || f.eigentuemer === filter)
      .filter(
        (f) =>
          !suchtext ||
          f.bezeichnung.toLowerCase().includes(suchtext) ||
          f.funkrufname.toLowerCase().includes(suchtext) ||
          f.kennzeichen.toLowerCase().includes(suchtext),
      );
  });

  ngOnInit(): void {
    if (!this.eingebettet()) void this.store.listeLaden();
  }

  neuesFahrzeug(): void {
    this.store.neuesFahrzeugBeginnen();
    void this.router.navigate(['/fahrzeuge/neu']);
  }
}
