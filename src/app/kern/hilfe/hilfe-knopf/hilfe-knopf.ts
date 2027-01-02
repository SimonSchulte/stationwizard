import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HilfeDienst } from '../hilfe-dienst';
import type { HilfeZiel } from '../hilfe-ziel';

/** Fragezeichen, das die Hilfe an der passenden Stelle öffnet. */
@Component({
  selector: 'app-hilfe-knopf',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './hilfe-knopf.html',
  styleUrl: './hilfe-knopf.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HilfeKnopf {
  readonly ziel = input.required<HilfeZiel>();
  /** Worum es geht, wenn der Knopf nicht für die ganze Seite steht. */
  readonly beschriftung = input('Hilfe zu dieser Seite');

  protected readonly hilfe = inject(HilfeDienst);
}
