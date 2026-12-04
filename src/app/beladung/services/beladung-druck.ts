import { Injectable, inject } from '@angular/core';
import { heuteIso } from '../../kern/kalender/datum';
import { PdfAusgabe } from '../../kern/pdf/pdf-ausgabe';
import { ladePdfBibliothek } from '../../kern/pdf/pdf-bibliothek';
import { baueBeladungsDefinition } from './beladung-pdf-definition';
import { BeladungsZettel } from './beladung-zettel';

/** Dateiname ohne Zeichen, die Betriebssysteme in Dateinamen nicht zulassen. */
export function beladungDateiname(titel: string, datum: string): string {
  const bereinigt = titel
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return `Beladung ${bereinigt || 'Fahrzeug'} ${datum}.pdf`;
}

/**
 * Druck der Beladungszettel. `drucken` öffnet direkt den Druckdialog des Browsers (Rückfall: Download,
 * siehe `PdfAusgabe`). Fehler werden geworfen; der Aufrufer meldet sie.
 */
@Injectable({ providedIn: 'root' })
export class BeladungDruckDienst {
  private readonly ausgabe = inject(PdfAusgabe);

  /** `false`, wenn es nichts zu drucken gab. */
  async drucken(zettel: readonly BeladungsZettel[], titel: string): Promise<boolean> {
    if (zettel.length === 0) return false;
    const pdfMake = await this.ladeBibliothek();
    const bytes = Uint8Array.from(
      await pdfMake.createPdf(baueBeladungsDefinition(zettel, `Beladung ${titel}`)).getBuffer(),
    );
    await this.ausgabe.drucken(bytes, beladungDateiname(titel, heuteIso()));
    return true;
  }

  /** Naht für Tests: Bibliothek und Schriften werden erst beim Drucken geladen. */
  ladeBibliothek(): ReturnType<typeof ladePdfBibliothek> {
    return ladePdfBibliothek();
  }
}
