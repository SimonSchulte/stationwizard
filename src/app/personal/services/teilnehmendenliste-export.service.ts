import { Injectable, inject } from '@angular/core';
import type { DateiVorlageDienst } from '../../kern/dateien/datei-vorlage-dienst';
import { formatiereDatum, heuteIso } from '../../kern/kalender/datum';
import { PdfAusgabe } from '../../kern/pdf/pdf-ausgabe';
import { ladePdfBibliothek } from '../../kern/pdf/pdf-bibliothek';
import { ladeJohanniterLogo, ladeMavenSchrift } from '../../kern/pdf/pdf-ci-assets';
import { dateiHerunterladen } from '../../kern/storage/datei-storage';
import {
  AlarmierungsnachweisVorlageService,
  TeilnehmendenlisteVorlageService,
} from './fuehrerschein-vorlage.service';
import {
  WORD_MEDIENTYP,
  listenDokumentFuellen,
  listenVorlageLesen,
} from './teilnehmendenliste-dokument';
import { baueListenPdfDefinition } from './teilnehmendenliste-pdf-definition';
import {
  seitenAufteilen,
  type ListenArt,
  type ListenKopf,
  type ListenZeile,
} from './teilnehmendenliste';

export interface ListenAuftrag {
  art: ListenArt;
  kopf: ListenKopf;
  personen: readonly Omit<ListenZeile, 'nr'>[];
  /** Kalendertag im Dateinamen, `JJJJ-MM-TT`. */
  tag: string;
  mitWord: boolean;
}

/** Erzeugt PDF und auf Wunsch Word-Datei im Browser; Fehler meldet der Aufrufer. */
@Injectable({ providedIn: 'root' })
export class TeilnehmendenlisteExport {
  private readonly ausgabe = inject(PdfAusgabe);
  private readonly vorlagen: Readonly<Record<ListenArt, DateiVorlageDienst>> = {
    teilnehmendenliste: inject(TeilnehmendenlisteVorlageService),
    alarmierungsnachweis: inject(AlarmierungsnachweisVorlageService),
  };

  async vorlageVorhanden(art: ListenArt): Promise<boolean> {
    return (await this.vorlagen[art].metadatenLaden()).vorhanden;
  }

  /** Lädt erst herunter, wenn alle gewünschten Dateien fertig sind. */
  async exportieren(auftrag: ListenAuftrag): Promise<void> {
    const { art, kopf } = auftrag;
    const vorlage = await listenVorlageLesen(await this.vorlagen[art].datenLaden(), art);
    const seiten = seitenAufteilen(auftrag.personen);
    const gedrucktAm = formatiereDatum(heuteIso());

    const word = auftrag.mitWord
      ? await listenDokumentFuellen(vorlage, kopf, seiten, gedrucktAm)
      : null;
    const pdfMake = await ladePdfBibliothek();
    const [logo] = await Promise.all([ladeJohanniterLogo(), ladeMavenSchrift(pdfMake)]);
    const definition = baueListenPdfDefinition(
      art,
      kopf,
      seiten,
      vorlage.angaben,
      gedrucktAm,
      logo,
    );
    const pdf = Uint8Array.from(await pdfMake.createPdf(definition).getBuffer());

    const name = `${art}-${auftrag.tag}`;
    this.ausgabe.herunterladen(pdf, `${name}.pdf`);
    if (word) dateiHerunterladen(word, `${name}.docx`, WORD_MEDIENTYP);
  }
}
