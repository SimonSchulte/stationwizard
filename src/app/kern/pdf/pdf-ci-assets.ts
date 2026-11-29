/**
 * Corporate-Design-Dateien der PDF-Exporte: die Schrift Maven Pro (SIL Open Font License, Lizenz
 * liegt neben den Dateien) und das Logo. Beides liegt unter `public/` und wird erst beim ersten
 * Export von derselben Origin geladen, nie beim Start der Anwendung.
 */

type PdfMakeInstanz = Awaited<ReturnType<typeof import('./pdf-bibliothek').ladePdfBibliothek>>;

export const MAVEN_SCHRIFT = 'MavenPro';

const SCHRIFT_DATEIEN = {
  normal: 'MavenPro_400Regular.ttf',
  mittel: 'MavenPro_500Medium.ttf',
  fett: 'MavenPro_700Bold.ttf',
} as const;

const SCHRIFT_PFAD = '/schriften/maven-pro/';
const LOGO_PFAD = '/pdf/johanniter-logo.svg';

let geladeneSchrift: Promise<void> | null = null;
let geladenesLogo: Promise<string> | null = null;

async function holeDatei(pfad: string): Promise<Response> {
  const antwort = await fetch(pfad, { credentials: 'same-origin' });
  if (!antwort.ok) {
    throw new Error(`Die Datei ${pfad} konnte nicht geladen werden (HTTP ${antwort.status}).`);
  }
  return antwort;
}

function alsBase64(puffer: ArrayBuffer): string {
  const bytes = new Uint8Array(puffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

/**
 * Meldet Maven Pro (Regular, Medium, Bold) bei pdfmake an. Maven Pro hat keine Kursivschnitte; sie
 * fallen auf die geraden Schnitte zurück, Hervorhebung läuft deshalb über Gewicht und Farbe.
 * Schlägt das Laden fehl, versucht der nächste Aufruf es erneut.
 */
export async function ladeMavenSchrift(pdfMake: PdfMakeInstanz): Promise<void> {
  geladeneSchrift ??= (async () => {
    const dateien = await Promise.all(
      Object.values(SCHRIFT_DATEIEN).map(async (name) => ({
        name,
        daten: alsBase64(await (await holeDatei(SCHRIFT_PFAD + name)).arrayBuffer()),
      })),
    );
    pdfMake.addVirtualFileSystem(Object.fromEntries(dateien.map((d) => [d.name, d.daten])));
    pdfMake.addFonts({
      [MAVEN_SCHRIFT]: {
        normal: SCHRIFT_DATEIEN.normal,
        bold: SCHRIFT_DATEIEN.fett,
        italics: SCHRIFT_DATEIEN.normal,
        bolditalics: SCHRIFT_DATEIEN.fett,
      },
      [`${MAVEN_SCHRIFT}Medium`]: {
        normal: SCHRIFT_DATEIEN.mittel,
        bold: SCHRIFT_DATEIEN.fett,
        italics: SCHRIFT_DATEIEN.mittel,
        bolditalics: SCHRIFT_DATEIEN.fett,
      },
    });
  })();
  try {
    await geladeneSchrift;
  } catch (ursache) {
    geladeneSchrift = null;
    throw ursache;
  }
}

/** Das Johanniter-Logo als SVG-Text (aus der Word-Vorlage übernommen). */
export async function ladeJohanniterLogo(): Promise<string> {
  geladenesLogo ??= holeDatei(LOGO_PFAD).then((antwort) => antwort.text());
  try {
    return await geladenesLogo;
  } catch (ursache) {
    geladenesLogo = null;
    throw ursache;
  }
}
