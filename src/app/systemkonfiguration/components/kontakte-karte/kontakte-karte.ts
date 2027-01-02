import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/** Postfach-Adressen als Kontakte herunterladen; rein darstellend. */
@Component({
  selector: 'app-kontakte-karte',
  imports: [MatButtonModule, MatCardModule, MatIconModule, RouterLink],
  templateUrl: './kontakte-karte.html',
  styleUrl: './kontakte-karte.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KontakteKarte {
  readonly bereit = input(false);
  readonly heruntergeladen = output<'csv' | 'vcf'>();
}
