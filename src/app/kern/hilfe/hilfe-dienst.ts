import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MeldungsDienst } from '../zustand/meldungs-dienst';
import type { HilfeZiel } from './hilfe-ziel';

/** Öffnet die Anwenderdokumentation an einer Stelle; Panel und Texte laden erst dabei. */
@Injectable({ providedIn: 'root' })
export class HilfeDienst {
  private readonly dialog = inject(MatDialog);
  private readonly meldungen = inject(MeldungsDienst);
  private oeffnetGerade = false;

  async oeffnen(ziel: HilfeZiel): Promise<void> {
    if (this.oeffnetGerade) return;
    this.oeffnetGerade = true;
    try {
      const { HilfePanel } = await import('./hilfe-panel/hilfe-panel');
      this.dialog.open<InstanceType<typeof HilfePanel>, string>(HilfePanel, {
        data: ziel,
        position: { top: '0', right: '0' },
        width: 'min(540px, 100vw)',
        maxWidth: '100vw',
        height: '100dvh',
        maxHeight: '100dvh',
        panelClass: 'dialog-vollbild',
        ariaLabel: 'Hilfe',
        autoFocus: false,
        restoreFocus: true,
      });
    } catch {
      this.meldungen.fehler('Die Hilfe konnte nicht geladen werden. Bitte die Verbindung prüfen.');
    } finally {
      this.oeffnetGerade = false;
    }
  }
}
