import type { Router } from '@angular/router';

/**
 * Ziel des Zurück-Pfeils: die Seite, von der die Person kam, sofern sie zu den erlaubten Pfaden
 * gehört; sonst das Standardziel (Direkteinstieg, Lesezeichen). Im Konstruktor aufrufen, solange
 * die Navigation zur Seite noch läuft.
 */
export function zurueckZiel(
  router: Pick<Router, 'currentNavigation'>,
  erlaubt: readonly string[],
  standard: string,
): string {
  const vorher = router.currentNavigation()?.previousNavigation?.finalUrl?.toString() ?? '';
  const pfad = vorher.split(/[?#]/)[0] ?? '';
  return erlaubt.includes(pfad) ? pfad : standard;
}
