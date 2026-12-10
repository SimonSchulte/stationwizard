import { Injectable, inject } from '@angular/core';
import { PdfAusgabe, PdfAusgabeWeg } from '../../kern/pdf/pdf-ausgabe';
import { ladePdfBibliothek } from '../../kern/pdf/pdf-bibliothek';
import { ladeJohanniterLogo, ladeMavenSchrift } from '../../kern/pdf/pdf-ci-assets';
import type { HiorgAbgleich } from './hiorg-abgleich';
import { baueDruckSeiten } from './jahresplan-druck-modell';
import { baueJahresueberblick } from './jahresueberblick';
import { baueJahresueberblickPdfDefinition } from './jahresueberblick-pdf-definition';
import { baueJahresplanPdfDefinition } from './jahresplan-pdf-definition';
import { baueJahresraster } from './jahresraster';
import type { WochenZeile } from './plan-raster';

/**
 * Druck der Jahresansicht „Alle Termine“ als PDF (A4 quer, ein Monat je Seite). Gedruckt wird
 * immer alles – Plan, HiOrg-Dienste, Veranstaltungen, Feiertage –, unabhängig vom Filter am
 * Bildschirm. Fehler werden geworfen; der Aufrufer meldet sie.
 */
@Injectable({ providedIn: 'root' })
export class JahresplanDruckDienst {
  private readonly ausgabe = inject(PdfAusgabe);

  async ausgeben(
    jahr: number,
    wochen: readonly WochenZeile[],
    abgleich: HiorgAbgleich,
    weg: PdfAusgabeWeg,
  ): Promise<void> {
    const pdfMake = await ladePdfBibliothek();
    const [logo] = await Promise.all([ladeJohanniterLogo(), ladeMavenSchrift(pdfMake)]);
    const seiten = baueDruckSeiten(baueJahresraster(wochen, abgleich).monate);
    const definition = baueJahresplanPdfDefinition(seiten, jahr, logo);
    const daten = Uint8Array.from(await pdfMake.createPdf(definition).getBuffer());
    await this.ausgabe.ausgeben(daten, `Jahresplan ${jahr}.pdf`, weg);
  }

  /** Druck des Jahresüberblicks (nur die Diensttage, A4 quer, eine Seite). */
  async ueberblickAusgeben(
    jahr: number,
    wochen: readonly WochenZeile[],
    abgleich: HiorgAbgleich,
    diensttagLabel: string,
    weg: PdfAusgabeWeg,
  ): Promise<void> {
    const pdfMake = await ladePdfBibliothek();
    const [logo] = await Promise.all([ladeJohanniterLogo(), ladeMavenSchrift(pdfMake)]);
    const daten = baueJahresueberblick(wochen, abgleich.tageMitAbweichung);
    const definition = baueJahresueberblickPdfDefinition(daten, jahr, diensttagLabel, logo);
    const puffer = Uint8Array.from(await pdfMake.createPdf(definition).getBuffer());
    await this.ausgabe.ausgeben(puffer, `Jahresüberblick ${jahr}.pdf`, weg);
  }
}
