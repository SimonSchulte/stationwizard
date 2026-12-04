import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BeladungFach } from '../../models/beladung.model';
import { kistenSumme } from '../../services/beladung-bearbeiten';
import { beginneZiehen, gezogenerWagen, zieht } from '../../services/beladung-drag';

/** Die Wagen einer Beladung in ihrer Reihenfolge (= Nummer). Rein darstellend, Änderungen als Ausgänge. */
@Component({
  selector: 'app-wagen-liste',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatTooltipModule],
  templateUrl: './wagen-liste.html',
  styleUrl: './wagen-liste.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WagenListe {
  readonly wagen = input.required<readonly BeladungFach[]>();
  /** Die Liste zeigt Wagen oder Fächer des Fahrzeugs; Fächer haben keinen Platz im Raster. */
  readonly art = input<'wagen' | 'fach'>('wagen');
  readonly gewaehlt = input<string | null>(null);
  /** Weitere Wagen sind nicht mehr möglich. */
  readonly voll = input(false);

  readonly wagenGewaehlt = output<string>();
  readonly hinzugefuegt = output<string>();
  readonly verschoben = output<{ id: string; schritt: number }>();
  readonly entfernt = output<string>();

  protected readonly neuerName = signal('');
  /** Wagen, über dem gerade ein anderer schwebt (Ziel des Umsortierens). */
  protected readonly zielId = signal<string | null>(null);
  protected readonly kistenSumme = kistenSumme;
  protected readonly istFach = computed(() => this.art() === 'fach');

  protected ohnePlatz(eintrag: BeladungFach): boolean {
    return !this.istFach() && !('platz' in eintrag && eintrag.platz);
  }

  protected ziehen(ereignis: DragEvent, wagenId: string): void {
    beginneZiehen(ereignis, wagenId);
  }

  protected darueber(ereignis: DragEvent, wagenId: string): void {
    if (!zieht(ereignis)) return;
    ereignis.preventDefault();
    if (ereignis.dataTransfer) ereignis.dataTransfer.dropEffect = 'move';
    this.zielId.set(wagenId);
  }

  protected verlassen(wagenId: string): void {
    if (this.zielId() === wagenId) this.zielId.set(null);
  }

  /** Legt ein gezogener Wagen auf eine Zeile ab, nimmt er deren Platz in der Reihenfolge ein. */
  protected ablegen(ereignis: DragEvent, zielWagenId: string): void {
    this.zielId.set(null);
    const quelleId = gezogenerWagen(ereignis);
    if (!quelleId) return;
    ereignis.preventDefault();
    const liste = this.wagen();
    const von = liste.findIndex((w) => w.id === quelleId);
    const nach = liste.findIndex((w) => w.id === zielWagenId);
    if (von >= 0 && nach >= 0 && von !== nach)
      this.verschoben.emit({ id: quelleId, schritt: nach - von });
  }

  protected hinzufuegen(): void {
    const name = this.neuerName().trim();
    if (name === '' || this.voll()) return;
    this.hinzugefuegt.emit(name);
    this.neuerName.set('');
  }
}
