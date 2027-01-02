import { KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import type { HilfeBlock } from '../hilfe.model';
import { hilfeVerweis, type HilfeEintrag } from '../hilfe-inhalt';
import { zerlegeHilfeText } from '../hilfe-text';

/** Id der Überschrift einer Stelle, Ziel des Sprungs. */
export function hilfeAnker(ziel: string): string {
  return 'hilfe-' + ziel.replace('/', '-');
}

/** Ein Kapitel der Anleitung, im Hilfepanel und auf der Leseseite gleich dargestellt. */
@Component({
  selector: 'app-hilfe-kapitel',
  imports: [KeyValuePipe, MatIconModule, NgTemplateOutlet, RouterLink],
  templateUrl: './hilfe-kapitel.html',
  styleUrl: './hilfe-kapitel.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HilfeKapitelAnsicht {
  readonly eintrag = input.required<HilfeEintrag>();
  /** Zeigt „Seite öffnen“; im Panel steht die Person meist schon auf der Seite. */
  readonly mitSeitenlink = input(false);
  /** Verweis auf eine andere Stelle; mit Strg oder mittlerer Taste öffnet der Browser ihn selbst. */
  readonly verweisGewaehlt = output<string>();

  protected readonly verweise = computed(() =>
    (this.eintrag().kapitel.siehe ?? []).map(hilfeVerweis).filter((verweis) => verweis !== null),
  );

  protected readonly anker = hilfeAnker;
  protected readonly teile = zerlegeHilfeText;
  /** Reihenfolge des Inhalts statt alphabetisch. */
  protected readonly unsortiert = (): number => 0;

  protected schritte(block: HilfeBlock): readonly string[] | null {
    return typeof block !== 'string' && 'schritte' in block ? block.schritte : null;
  }

  protected punkte(block: HilfeBlock): readonly string[] | null {
    return typeof block !== 'string' && 'punkte' in block ? block.punkte : null;
  }

  protected hinweis(block: HilfeBlock): string | null {
    return typeof block !== 'string' && 'hinweis' in block ? block.hinweis : null;
  }

  protected absatz(block: HilfeBlock): string | null {
    return typeof block === 'string' ? block : null;
  }

  protected waehlen(ereignis: MouseEvent, ziel: string): void {
    if (ereignis.ctrlKey || ereignis.metaKey || ereignis.shiftKey) return;
    ereignis.preventDefault();
    this.verweisGewaehlt.emit(ziel);
  }
}
