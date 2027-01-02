import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import type { MailArt } from '../../mail-arten';
import {
  VERSANDWEG_LABEL,
  type Einstellungen,
  type Versandweg,
} from '../../models/systemkonfiguration.model';
import { VersandwegAuswahl } from '../versandweg-auswahl/versandweg-auswahl';

/**
 * Eine E-Mail-Art mit Empfängern, Betreff und Versandweg auf einen Blick; „Bearbeiten“ klappt die
 * Felder auf. Rein darstellend: jede Eingabe wird als Änderung des Entwurfs gemeldet, gespeichert
 * wird auf der Seite.
 */
@Component({
  selector: 'app-mail-karte',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    RouterLink,
    VersandwegAuswahl,
  ],
  templateUrl: './mail-karte.html',
  styleUrl: './mail-karte.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailKarte {
  readonly art = input.required<MailArt>();
  /** Aktueller Entwurf. */
  readonly werte = input.required<Einstellungen>();
  /** Zuletzt gespeicherter Stand, für den Hinweis „Nicht gespeichert“. */
  readonly gespeichert = input.required<Einstellungen>();
  /** Versandwege, die am Worker eingerichtet sind. */
  readonly eingerichtet = input.required<readonly Versandweg[]>();
  readonly aenderbar = input(true);
  readonly geaendert = output<Partial<Einstellungen>>();

  protected readonly offen = signal(false);
  /** Fällt das Änderungsrecht weg, schließen sich auch die Felder. */
  protected readonly bearbeitet = computed(() => this.offen() && this.aenderbar());

  protected readonly empfaenger = computed(() =>
    this.art().empfaenger.map((eintrag) => ({
      ...eintrag,
      wert: String(this.werte()[eintrag.feld]),
    })),
  );
  protected readonly betreff = computed(() => String(this.werte()[this.art().betreff]));
  protected readonly versandweg = computed(() => this.werte()[this.art().versandweg]);
  protected readonly versandwegLabel = computed(() => VERSANDWEG_LABEL[this.versandweg()]);
  protected readonly wegEingerichtet = computed(() =>
    this.eingerichtet().includes(this.versandweg()),
  );
  protected readonly ungespeichert = computed(() => {
    const art = this.art();
    return [...art.empfaenger.map((eintrag) => eintrag.feld), art.betreff, art.versandweg].some(
      (feld) => this.werte()[feld] !== this.gespeichert()[feld],
    );
  });

  protected textAendern(feld: keyof Einstellungen, ereignis: Event): void {
    this.geaendert.emit({ [feld]: (ereignis.target as HTMLInputElement).value });
  }

  protected versandwegAendern(weg: Versandweg): void {
    this.geaendert.emit({ [this.art().versandweg]: weg });
  }
}
