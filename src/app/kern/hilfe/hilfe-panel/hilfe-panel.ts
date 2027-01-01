import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { findeHilfe } from '../hilfe-inhalt';
import { HilfeKapitelAnsicht, hilfeAnker } from '../hilfe-kapitel/hilfe-kapitel';

/**
 * Hilfe neben der Seite: zeigt das Kapitel zum Sprungziel, Verweise wechseln nur den Inhalt des
 * Panels. Die Seite darunter bleibt mit allen Eingaben stehen; „Gesamte Anleitung“ öffnet
 * deshalb einen neuen Tab.
 */
@Component({
  selector: 'app-hilfe-panel',
  imports: [HilfeKapitelAnsicht, MatButtonModule, MatDialogModule, MatIconModule, MatTooltipModule],
  templateUrl: './hilfe-panel.html',
  styleUrl: './hilfe-panel.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HilfePanel {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly verlauf = signal<readonly string[]>([inject<string>(MAT_DIALOG_DATA)]);

  protected readonly ziel = computed(() => this.verlauf().at(-1) ?? '');
  protected readonly stelle = computed(() => findeHilfe(this.ziel()));
  protected readonly kannZurueck = computed(() => this.verlauf().length > 1);

  constructor() {
    this.springen();
  }

  protected oeffnen(ziel: string): void {
    this.verlauf.update((bisher) => [...bisher, ziel]);
    this.springen();
  }

  protected zurueck(): void {
    this.verlauf.update((bisher) => bisher.slice(0, -1));
    this.springen();
  }

  /** Ein Abschnitt rückt an den oberen Rand, ein Kapitel beginnt am Anfang. */
  private springen(): void {
    afterNextRender(
      () => {
        const ueberschrift = this.element.nativeElement.querySelector<HTMLElement>(
          '#' + hilfeAnker(this.ziel()),
        );
        ueberschrift?.scrollIntoView({ block: 'start' });
        ueberschrift?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
