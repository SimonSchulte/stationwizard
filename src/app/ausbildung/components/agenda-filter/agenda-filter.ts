import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { KATEGORIE_FARBEN } from '../../data/kategorien';
import { KATEGORIEN, Kategorie } from '../../models/plan.model';
import { TypFilter } from '../../services/agenda';

/**
 * Filter der Agendaliste nach Kategorie und Typ. Am Desktop steht er über der Liste, am Handy
 * im Filterbereich des Jahresplans; rein darstellend.
 */
@Component({
  selector: 'app-agenda-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatChipsModule],
  templateUrl: './agenda-filter.html',
  styleUrl: './agenda-filter.less',
})
export class AgendaFilter {
  /** Leer bedeutet: alle Kategorien. */
  readonly kategorien = model<ReadonlySet<Kategorie>>(new Set());
  readonly typ = model<TypFilter>('alle');

  readonly kategorieOptionen = KATEGORIEN;
  readonly typOptionen: readonly { readonly wert: TypFilter; readonly text: string }[] = [
    { wert: 'alle', text: 'Alle Typen' },
    { wert: 'dienst', text: 'Dienste' },
    { wert: 'termin', text: 'Termine' },
  ];

  farbe(kategorie: Kategorie): string {
    return KATEGORIE_FARBEN[kategorie];
  }

  schalteKategorie(kategorie: Kategorie): void {
    const neu = new Set(this.kategorien());
    if (!neu.delete(kategorie)) {
      neu.add(kategorie);
    }
    this.kategorien.set(neu);
  }
}
