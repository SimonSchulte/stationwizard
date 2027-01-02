import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { zipLesen, zipSchreiben } from '../../../kern/dateien/zip';
import { WorkerClient } from '../../../kern/worker-client';
import { Fuehrerscheinliste } from './fuehrerscheinliste';

const DOCX_TYP = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Formularfeldzelle wie in der echten Vorlage – siehe fuehrerschein-dokument.spec.ts. */
function formularfeldZelle(): string {
  return (
    '<w:tc><w:p>' +
    '<w:r w:rsidRPr="a"><w:fldChar w:fldCharType="begin">' +
    '<w:ffData><w:name w:val="Text2" /><w:enabled /><w:calcOnExit w:val="0" /><w:textInput /></w:ffData>' +
    '</w:fldChar></w:r>' +
    '<w:r w:rsidRPr="a"><w:instrText xml:space="preserve"> FORMTEXT </w:instrText></w:r>' +
    '<w:r w:rsidRPr="a"><w:fldChar w:fldCharType="separate" /></w:r>' +
    '<w:r w:rsidRPr="a"><w:t> </w:t></w:r>' +
    '<w:r w:rsidRPr="a"><w:fldChar w:fldCharType="end" /></w:r>' +
    '</w:p></w:tc>'
  );
}

function einfacheZelle(text = ''): string {
  return `<w:tc><w:p><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p></w:tc>`;
}

async function vorlageDatei(): Promise<ArrayBuffer> {
  const kopf = [
    einfacheZelle('Name des Mitarbeitenden'),
    einfacheZelle(''),
    einfacheZelle('Datum d. Ausstellung'),
    einfacheZelle('Identifikations-Nr. der Fahrerlaubnis'),
  ].join('');
  const daten = [
    formularfeldZelle(),
    einfacheZelle(),
    formularfeldZelle(),
    formularfeldZelle(),
  ].join('');
  const xml =
    '<?xml version="1.0"?><w:document><w:body>' +
    `<w:tbl><w:tr>${kopf}</w:tr><w:tr>${daten}</w:tr></w:tbl>` +
    '</w:body></w:document>';
  const archiv = await zipSchreiben([
    { name: 'word/document.xml', daten: new TextEncoder().encode(xml) },
  ]);
  return archiv.buffer as ArrayBuffer;
}

function aufbauen(antworten: Record<string, unknown>, anfragen?: WorkerClient['anfragen']) {
  const json = vi.fn(async (pfad: string, _optionen?: RequestInit) => antworten[pfad]);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: WorkerClient, useValue: { json, anfragen } }],
  });
  const seite = TestBed.runInInjectionContext(() => new Fuehrerscheinliste());
  return { seite, json };
}

function vorlagenAntwort(
  metadaten: Record<string, unknown>,
  etag: string | null = '"1"',
): Response {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (etag) headers.set('ETag', etag);
  return new Response(JSON.stringify(metadaten), { status: 200, headers });
}

describe('Fuehrerscheinliste', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ruft ohne Verbindung kein Personal ab', async () => {
    const { seite, json } = aufbauen({
      '/api/hiorg/verbindung': { eingerichtet: true, verbunden: false, modus: 'manuell' },
    });
    await seite.laden();
    expect(seite.verbindung()).toBe('getrennt');
    expect(json).not.toHaveBeenCalledWith('/api/hiorg/personal');
  });

  it('filtert nach Name und Führerscheinklasse und zeigt das Datum deutsch', async () => {
    const { seite } = aufbauen({
      '/api/hiorg/verbindung': { eingerichtet: true, verbunden: true, modus: 'manuell' },
      '/api/hiorg/personal': {
        personen: [
          {
            id: 'a',
            vorname: 'Erika',
            nachname: 'Beispiel',
            gruppen: [],
            qualifikationen: [],
            fahrerlaubnis: {
              klassen: ['B', 'BE'],
              beschraenkung: null,
              fuehrerscheinnummer: '7B9205K0C65',
              fuehrerscheindatum: '1995-11-01',
            },
          },
          {
            id: 'b',
            vorname: 'Max',
            nachname: 'Muster',
            gruppen: [],
            qualifikationen: [],
            fahrerlaubnis: null,
          },
        ],
      },
    });
    await seite.laden();
    expect(seite.personen().length).toBe(2);
    seite.suche.set('be');
    expect(seite.gefiltert().map((p) => p.id)).toEqual(['a']);
    seite.suche.set('muster');
    expect(seite.gefiltert().map((p) => p.id)).toEqual(['b']);
    expect(seite.fuehrerscheindatum(seite.personen()[0])).toBe('01.11.1995');
    expect(seite.fuehrerscheindatum(seite.personen()[1])).toBe('');
    // '7B9205K0C65' hat keine korrekte Prüfziffer (erwartet wäre 'X', nicht '6').
    expect(seite.pruefziffer(seite.personen()[0])).toBe('ungueltig');
    expect(seite.pruefziffer(seite.personen()[1])).toBeNull();
  });

  it('nimmt in die Dokumentzeilen nur Personen mit erfasster Führerscheinnummer auf', async () => {
    const { seite } = aufbauen({
      '/api/hiorg/verbindung': { eingerichtet: true, verbunden: true, modus: 'manuell' },
      '/api/hiorg/personal': {
        personen: [
          {
            id: 'a',
            vorname: 'Erika',
            nachname: 'Beispiel',
            gruppen: [],
            qualifikationen: [],
            fahrerlaubnis: {
              klassen: ['B'],
              beschraenkung: null,
              fuehrerscheinnummer: 'B072RRE2I50',
              fuehrerscheindatum: '2020-06-15',
            },
          },
          { id: 'b', vorname: 'Max', nachname: 'Muster', gruppen: [], qualifikationen: [] },
        ],
      },
    });
    await seite.laden();
    expect(seite.dokumentZeilen()).toEqual([
      { name: 'Beispiel, Erika', ort: '', datum: '15.06.2020', nummer: 'B072RRE2I50' },
    ]);
  });

  it('meldet den Vorlagenstatus', async () => {
    const anfragen = vi.fn(async () =>
      vorlagenAntwort({
        vorhanden: true,
        dateiname: 'fahrerlaubnis.docx',
        version: 1,
        geaendertAm: 'x',
        geaendertVon: 'y',
      }),
    );
    const { seite } = aufbauen({}, anfragen);
    await seite.vorlageLaden();
    expect(seite.vorlage()?.vorhanden).toBe(true);
  });

  it('lädt die Vorlage, füllt sie und stößt den Download an', async () => {
    const erzeugteUrl = 'blob:erfunden';
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue(erzeugteUrl);
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const klickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const vorlage = await vorlageDatei();
    const anfragen = vi.fn(async (pfad: string) => {
      if (pfad === '/api/personal/fuehrerschein-vorlage/datei') {
        return new Response(vorlage, {
          status: 200,
          headers: { 'Content-Type': DOCX_TYP, ETag: '"1"' },
        });
      }
      throw new Error(`unerwarteter Pfad: ${pfad}`);
    });
    const { seite } = aufbauen(
      {
        '/api/hiorg/verbindung': { eingerichtet: true, verbunden: true, modus: 'manuell' },
        '/api/hiorg/personal': {
          personen: [
            {
              id: 'a',
              vorname: 'Erika',
              nachname: 'Beispiel',
              gruppen: [],
              qualifikationen: [],
              fahrerlaubnis: {
                klassen: ['B'],
                beschraenkung: null,
                fuehrerscheinnummer: 'B072RRE2I50',
                fuehrerscheindatum: '2020-06-15',
              },
            },
          ],
        },
      },
      anfragen,
    );
    await seite.laden();
    await seite.dokumentHerunterladen();

    expect(seite.dokumentFehler()).toBe('');
    expect(klickSpy).toHaveBeenCalledOnce();
    expect(createObjectUrlSpy).toHaveBeenCalledOnce();
    const geschriebeneDatei = createObjectUrlSpy.mock.calls[0]![0] as Blob;
    expect(geschriebeneDatei.type).toBe(DOCX_TYP);
    const xml = new TextDecoder().decode(
      (await zipLesen(await geschriebeneDatei.arrayBuffer())).find(
        (e) => e.name === 'word/document.xml',
      )!.daten,
    );
    expect(xml).toContain('Beispiel, Erika');
    expect(xml).toContain('B072RRE2I50');
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith(erzeugteUrl);
  });

  describe('ausstellende Behörde', () => {
    const PFAD = '/api/personal/fuehrerschein-angaben';
    const person = (id: string, nummer: string | null) => ({
      id,
      vorname: id,
      nachname: 'Muster',
      gruppen: [],
      qualifikationen: [],
      fahrerlaubnis: {
        klassen: ['B'],
        beschraenkung: null,
        fuehrerscheinnummer: nummer,
        fuehrerscheindatum: null,
      },
    });

    function mitAngaben(angaben: { angaben: object[] } | { unerwartet: true }) {
      return aufbauen({
        '/api/hiorg/verbindung': { eingerichtet: true, verbunden: true, modus: 'manuell' },
        '/api/hiorg/personal': {
          personen: [person('a', 'N1'), person('b', 'N2'), person('c', null)],
        },
        [PFAD]:
          'angaben' in angaben
            ? {
                angaben: angaben.angaben.map((a) => ({
                  ausstellungsbehoerde: null,
                  geprueftAm: null,
                  geprueftVon: null,
                  ...a,
                })),
              }
            : angaben,
      });
    }

    it('zeigt sie je HiOrg-Id, filtert Fehlende und trägt sie in die Dokumentzeilen ein', async () => {
      const { seite } = mitAngaben({
        angaben: [{ hiorgId: 'a', ausstellungsbehoerde: 'Bielefeld' }],
      });
      await seite.laden();
      expect(seite.dokumentZeilen().map((z) => z.ort)).toEqual(['Bielefeld', '']);
      seite.behoerdeFilter.set('ohne');
      // „c“ hat keine Nummer und steht nicht auf der Liste, fehlt also auch hier.
      expect(seite.gefiltert().map((p) => p.id)).toEqual(['b']);
    });

    it('speichert nur Geändertes und löscht mit leerem Feld', async () => {
      const { seite, json } = mitAngaben({
        angaben: [{ hiorgId: 'a', ausstellungsbehoerde: 'Bielefeld' }],
      });
      await seite.laden();
      json.mockClear();
      const [a, b] = seite.personen();

      seite.behoerdeGeaendert(a!, 'Bielefeld ');
      await seite.behoerdeSpeichern('a');
      expect(json).not.toHaveBeenCalled();

      seite.behoerdeGeaendert(b!, ' Kreis  Gütersloh');
      // Zweimal ausgelöst (Liste schließt, Feld verliert den Fokus): ein Schreibvorgang.
      await Promise.all([seite.behoerdeSpeichern('b'), seite.behoerdeSpeichern('b')]);
      expect(json).toHaveBeenCalledExactlyOnceWith(
        `${PFAD}/b`,
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ ausstellungsbehoerde: 'Kreis Gütersloh' }),
        }),
      );
      expect(seite.behoerdeVorschlaege()).toEqual(['Bielefeld', 'Kreis Gütersloh']);

      seite.behoerdeGeaendert(a!, '');
      await seite.behoerdeSpeichern('a');
      expect(json).toHaveBeenLastCalledWith(
        `${PFAD}/a`,
        expect.objectContaining({ body: JSON.stringify({ ausstellungsbehoerde: null }) }),
      );
      expect(seite.behoerden()?.has('a')).toBe(false);
    });

    it('speichert eine gelesene Behörde erst nach der Bestätigung', async () => {
      const { seite, json } = mitAngaben({
        angaben: [{ hiorgId: 'a', ausstellungsbehoerde: 'Bielefeld' }],
      });
      await seite.laden();
      json.mockClear();
      // Eine erfasste Behörde wird nie ersetzt.
      seite.behoerdeEintragen({ id: 'a', behoerde: 'Stadt Falsch' });
      expect(seite.behoerdeOffen('a')).toBe(false);

      seite.behoerdeEintragen({ id: 'b', behoerde: 'Stadt Falsch' });
      expect(seite.behoerdeOffen('b')).toBe(true);
      seite.behoerdenVerwerfen(['b']);
      expect(seite.behoerdeOffen('b')).toBe(false);
      expect(json).not.toHaveBeenCalled();

      seite.behoerdeEintragen({ id: 'b', behoerde: 'Kreis Herford' });
      expect(await seite.behoerdenSpeichern(['b'])).toBe(true);
      expect(seite.behoerden()?.get('b')).toBe('Kreis Herford');
      expect(seite.behoerdeOffen('b')).toBe(false);
      expect(json).toHaveBeenCalledOnce();
    });

    it('behält die Eingabe nach einem Fehler und erstellt dann kein Dokument', async () => {
      const { seite, json } = mitAngaben({ angaben: [] });
      await seite.laden();
      json.mockRejectedValue(new Error('Nicht erreichbar.'));
      seite.behoerdeGeaendert(seite.personen()[0]!, 'Herford');
      await seite.dokumentHerunterladen();
      expect(seite.behoerdeText(seite.personen()[0]!)).toBe('Herford');
      expect(seite.behoerdeFehler()).toContain('nicht gespeichert');
      expect(seite.dokumentFehler()).toContain('nicht erstellt');
    });

    it('zeigt die HiOrg-Liste auch, wenn die Behörden nicht ladbar sind', async () => {
      const { seite } = mitAngaben({ unerwartet: true });
      await seite.laden();
      expect(seite.personen().length).toBe(3);
      expect(seite.fehler()).toBe('');
      expect(seite.behoerdenFehler()).not.toBe('');
      expect(seite.behoerden()).toBeNull();
    });

    it('filtert nach erfasster Prüfung ab dem gewählten Tag', async () => {
      const { seite } = mitAngaben({
        angaben: [
          { hiorgId: 'a', geprueftAm: '2026-12-30T10:00:00.000Z', geprueftVon: 'x@example.test' },
        ],
      });
      await seite.laden();
      seite.pruefFilter.set('erfasst');
      expect(seite.gefiltert()).toEqual([]);
      seite.seitAendern(new Date(2026, 11, 30));
      expect(seite.gefiltert().map((p) => p.id)).toEqual(['a']);
      expect(seite.anzahlSeit()).toBe(1);
      seite.pruefFilter.set('offen');
      // „c“ hat keine Nummer und wird deshalb nicht geprüft.
      expect(seite.gefiltert().map((p) => p.id)).toEqual(['b']);
    });

    it('erfasst eine Prüfung und nennt Personen, bei denen das nicht gelang', async () => {
      const { seite, json } = mitAngaben({ angaben: [] });
      await seite.laden();
      const jetzt = new Date().toISOString();
      json.mockRejectedValueOnce(new Error('Nicht erreichbar.'));
      await seite.pruefungen.erfassen('a');
      expect(seite.nichtGespeichert()).toBe('a Muster');

      json.mockResolvedValue({ hiorgId: 'a', geprueftAm: jetzt, geprueftVon: 'x@example.test' });
      await seite.pruefungen.erneutSpeichern();
      expect(seite.nichtGespeichert()).toBe('');
      expect(seite.pruefungen.erfasst()?.get('a')?.am).toBe(jetzt);

      json.mockClear();
      await seite.pruefungen.erfassen('a');
      expect(json).not.toHaveBeenCalled();
    });

    it('zeigt das HiOrg-Datum, „–“ ohne Eintrag und nichts Erfundenes bei fehlender Antwort', async () => {
      const { seite, json } = mitAngaben({ angaben: [] });
      await seite.laden();
      json.mockResolvedValue({
        ueberpruefungen: [{ hiorgId: 'a', letztePruefung: '2026-07-10' }],
      });
      await seite.hiorgPruefungenLaden();
      const [a, b] = seite.personen();
      expect(seite.hiorgPruefung(a!)).toBe('10.07.2026');
      expect(seite.hiorgPruefung(b!)).toBeNull();
      expect(json).toHaveBeenLastCalledWith(
        '/api/hiorg/fuehrerscheinueberpruefungen',
        expect.objectContaining({ body: JSON.stringify({ ids: ['a', 'b'] }) }),
      );
    });

    it('zeigt beide Prüfspalten nebeneinander', async () => {
      const { json } = mitAngaben({
        angaben: [
          { hiorgId: 'a', geprueftAm: '2026-12-30T10:00:00.000Z', geprueftVon: 'x@example.test' },
        ],
      });
      const antworten = json.getMockImplementation()!;
      json.mockImplementation(async (pfad) =>
        pfad === '/api/hiorg/fuehrerscheinueberpruefungen'
          ? { ueberpruefungen: [{ hiorgId: 'a', letztePruefung: '2026-07-10' }] }
          : antworten(pfad),
      );
      const ansicht = TestBed.createComponent(Fuehrerscheinliste);
      await vi.waitFor(async () => {
        await ansicht.whenStable();
        const zeile = (ansicht.nativeElement as HTMLElement).querySelector('tbody tr');
        expect(zeile?.textContent).toContain('30.12.2026');
        expect(zeile?.textContent).toContain('10.07.2026');
      });
    });
  });
});
