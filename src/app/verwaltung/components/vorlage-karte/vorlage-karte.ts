import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import type { DateiVorlageMetadaten } from '../../../kern/dateien/datei-vorlage-dienst';
import { AnzeigenamePipe } from '../../../kern/text/anzeigename-pipe';
import type { VorlagenArt } from '../../vorlagen-arten';

/** Eine Dokumentvorlage mit hinterlegtem Stand, Hochladen und Herunterladen; rein darstellend. */
@Component({
  selector: 'app-vorlage-karte',
  imports: [
    AnzeigenamePipe,
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    RouterLink,
  ],
  templateUrl: './vorlage-karte.html',
  styleUrl: './vorlage-karte.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VorlageKarte {
  readonly art = input.required<VorlagenArt>();
  readonly stand = input.required<DateiVorlageMetadaten>();
  readonly laeuft = input(false);
  readonly gesperrt = input(false);
  readonly gewaehlt = output<File>();
  readonly heruntergeladen = output<void>();

  dateiGewaehlt(ereignis: Event): void {
    const eingabe = ereignis.target as HTMLInputElement;
    const datei = eingabe.files?.[0];
    // Zurücksetzen, damit dieselbe Datei nach einer Korrektur erneut wählbar ist.
    eingabe.value = '';
    if (datei) this.gewaehlt.emit(datei);
  }
}
