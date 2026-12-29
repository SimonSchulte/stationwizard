import { describe, expect, it } from 'vitest';
import type { Router } from '@angular/router';
import { zurueckZiel } from './zurueck-ziel';

function router(vorher: string | null): Router {
  return {
    currentNavigation: () => ({
      previousNavigation: vorher === null ? null : { finalUrl: { toString: () => vorher } },
    }),
  } as unknown as Router;
}

describe('zurueckZiel', () => {
  it('führt zur Herkunftsseite zurück', () => {
    expect(zurueckZiel(router('/fahrzeuge?x=1'), ['/fahrzeuge'], '/fahrzeuge/liste')).toBe(
      '/fahrzeuge',
    );
  });

  it('nimmt das Standardziel bei Direkteinstieg oder fremder Herkunft', () => {
    expect(zurueckZiel(router(null), ['/fahrzeuge'], '/fahrzeuge/liste')).toBe('/fahrzeuge/liste');
    expect(zurueckZiel(router('/kalender'), ['/fahrzeuge'], '/fahrzeuge/liste')).toBe(
      '/fahrzeuge/liste',
    );
  });
});
