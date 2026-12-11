import { Injectable, inject } from '@angular/core';
import { PdfAusgabe, PdfAusgabeWeg } from '../../kern/pdf/pdf-ausgabe';
import { ladePdfBibliothek } from '../../kern/pdf/pdf-bibliothek';
import { ladeJohanniterLogo, ladeMavenSchrift } from '../../kern/pdf/pdf-ci-assets';
import type { HiorgAbgleich } from './hiorg-abgleich';
import { heuteIso, formatiereDatum } from '../../kern/kalender/datum';
import { ApiSystemkonfigurationStorage } from '../../systemkonfiguration/storage/api-systemkonfiguration-storage';
import { baueDruckSeiten } from './jahresplan-druck-modell';
import { baueJahresueberblick } from './jahresueberblick';
import { baueJahresueberblickPdfDefinition } from './jahresueberblick-pdf-definition';
import { type Aushangangaben, baueJahresplanPdfDefinition } from './jahresplan-pdf-definition';
import { baueJahresraster } from './jahresraster';
import { baueAushangExcel, baueJahresplanZeilen, baueUeberblickZeilen } from './jahresplan-excel';
import { dateiHerunterladen } from '../../kern/storage/datei-storage';
import type { WochenZeile } from './plan-raster';

/**
 * Druck der Jahresansicht „Alle Termine“ als PDF (A4 quer, ein Monat je Seite). Gedruckt wird
 * immer alles – Plan, HiOrg-Dienste, Veranstaltungen, Feiertage –, unabhängig vom Filter am
 * Bildschirm. Fehler werden geworfen; der Aufrufer meldet sie.
 */
@Injectable({ providedIn: 'root' })
export class JahresplanDruckDienst {
  private readonly ausgabe = inject(PdfAusgabe);
  private readonly systemkonfiguration = inject(ApiSystemkonfigurationStorage);

  /** Stand (heute) und Verantwortlicher aus der Systemkonfiguration für den Fuß des Aushangs. */
  private async aushangangaben(): Promise<Aushangangaben> {
    const konfiguration = await this.systemkonfiguration.laden();
    return {
      stand: formatiereDatum(heuteIso()),
      verantwortlicher: konfiguration.einstellungen.aushangVerantwortlicher,
      ortsverein: konfiguration.einstellungen.organisationOrtsverein,
    };
  }

  async ausgeben(
    jahr: number,
    wochen: readonly WochenZeile[],
    abgleich: HiorgAbgleich,
    weg: PdfAusgabeWeg,
  ): Promise<void> {
    const pdfMake = await ladePdfBibliothek();
    const [logo, aushang] = await Promise.all([
      ladeJohanniterLogo(),
      this.aushangangaben(),
      ladeMavenSchrift(pdfMake),
    ]);
    const seiten = baueDruckSeiten(baueJahresraster(wochen, abgleich).monate);
    const definition = baueJahresplanPdfDefinition(seiten, jahr, logo, aushang);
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
    const [logo, aushang] = await Promise.all([
      ladeJohanniterLogo(),
      this.aushangangaben(),
      ladeMavenSchrift(pdfMake),
    ]);
    const daten = baueJahresueberblick(wochen, abgleich.tageMitAbweichung);
    const definition = baueJahresueberblickPdfDefinition(
      daten,
      jahr,
      diensttagLabel,
      logo,
      aushang,
    );
    const puffer = Uint8Array.from(await pdfMake.createPdf(definition).getBuffer());
    await this.ausgabe.ausgeben(puffer, `Jahresüberblick ${jahr}.pdf`, weg);
  }

  /** Excel-Fassung desselben Aushangs (Jahresplan „Alle Termine“ beziehungsweise Diensttage). */
  async excelHerunterladen(
    jahr: number,
    wochen: readonly WochenZeile[],
    abgleich: HiorgAbgleich,
    umfang: 'alle' | 'dienstabende',
  ): Promise<void> {
    const aushang = await this.aushangangaben();
    const [titel, zeilen] =
      umfang === 'alle'
        ? [
            `Jahresplan ${jahr}`,
            baueJahresplanZeilen(baueJahresraster(wochen, abgleich).monate, jahr),
          ]
        : [
            `Jahresüberblick ${jahr}`,
            baueUeberblickZeilen(baueJahresueberblick(wochen, abgleich.tageMitAbweichung)),
          ];
    const daten = await baueAushangExcel(titel, zeilen, aushang);
    dateiHerunterladen(
      daten,
      `${titel}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }
}
