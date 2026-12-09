import { istObjekt, istText } from '../../kern/text/pruefung';
import { MELDUNGS_ARTEN, MeldungsQuittung } from '../models/fahrzeug-meldung.model';

function istTextListe(wert: unknown): wert is string[] {
  return Array.isArray(wert) && wert.every(istText);
}

/** Prüft die Antwort des Workers auf eine gesendete An- oder Abmeldung. */
export function istMeldungsQuittung(wert: unknown): wert is MeldungsQuittung {
  return (
    istObjekt(wert) &&
    istText(wert['art']) &&
    (MELDUNGS_ARTEN as readonly string[]).includes(wert['art']) &&
    istTextListe(wert['gesendetAn']) &&
    istTextListe(wert['ohneAdresse']) &&
    istText(wert['gesendetAm']) &&
    istText(wert['gesendetVon']) &&
    istText(wert['versandweg'])
  );
}
