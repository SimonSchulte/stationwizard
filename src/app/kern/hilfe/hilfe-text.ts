export interface TextTeil {
  text: string;
  art: 'text' | 'fett' | 'eingabe';
}

/** Zerlegt einen Hilfetext an `**fett**` und Gravis-Zeichen; ein einzelnes Zeichen bleibt Text. */
export function zerlegeHilfeText(text: string): TextTeil[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/)
    .filter((teil) => teil !== '')
    .map((teil): TextTeil => {
      if (/^\*\*[^*]+\*\*$/.test(teil)) return { text: teil.slice(2, -2), art: 'fett' };
      if (/^`[^`]+`$/.test(teil)) return { text: teil.slice(1, -1), art: 'eingabe' };
      return { text: teil, art: 'text' };
    });
}
