import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { HILFE_BEREICHE } from '../kern/hilfe/hilfe.model';
import { sucheHilfe } from '../kern/hilfe/hilfe-inhalt';
import { HilfeKapitelAnsicht, hilfeAnker } from '../kern/hilfe/hilfe-kapitel/hilfe-kapitel';
import { schmalerBildschirm } from '../kern/schmaler-bildschirm';
import { Seitenkopf } from '../kern/seitenkopf/seitenkopf';
import { Suchfeld } from '../kern/suchfeld/suchfeld';
import { Leerzustand } from '../kern/zustand/zustand';

/** Die vollständige Anleitung zum Durchlesen, mit Inhaltsverzeichnis und Suche. */
@Component({
  selector: 'app-hilfe-seite',
  imports: [
    HilfeKapitelAnsicht,
    Leerzustand,
    MatButtonModule,
    MatExpansionModule,
    NgTemplateOutlet,
    RouterLink,
    Seitenkopf,
    Suchfeld,
  ],
  templateUrl: './hilfe-seite.html',
  styleUrl: './hilfe-seite.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HilfeSeite {
  private readonly dokument = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);

  protected readonly schmal = schmalerBildschirm();
  protected readonly suche = signal('');
  protected readonly inhaltOffen = signal(false);

  protected readonly gruppen = computed(() => {
    const treffer = sucheHilfe(this.suche());
    return HILFE_BEREICHE.map((bereich) => ({
      bereich,
      eintraege: treffer.filter((eintrag) => eintrag.kapitel.bereich === bereich),
    })).filter((gruppe) => gruppe.eintraege.length > 0);
  });

  private readonly ziel = toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      map((p) => [p.get('kapitel'), p.get('abschnitt')].filter((teil) => teil !== null).join('/')),
    ),
    { initialValue: '' },
  );

  constructor() {
    effect(() => {
      const ziel = this.ziel();
      if (ziel !== '') this.springen(ziel);
    });
  }

  /** Sprung innerhalb der Anleitung; eine aktive Suche würde das Ziel womöglich verbergen. */
  protected async oeffnen(ziel: string): Promise<void> {
    this.suche.set('');
    await this.router.navigate(['/hilfe', ...ziel.split('/')]);
    this.springen(ziel);
  }

  protected kapitelWaehlen(id: string): void {
    this.inhaltOffen.set(false);
    // Auch bei unveränderter Adresse springen, etwa nach dem Scrollen.
    this.springen(id);
  }

  private springen(ziel: string): void {
    afterNextRender(
      () => {
        const ueberschrift = this.dokument.getElementById(hilfeAnker(ziel));
        ueberschrift?.scrollIntoView({ block: 'start' });
        ueberschrift?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
