import type { Route, UrlMatchResult, UrlSegment } from '@angular/router';

/**
 * `/hilfe`, `/hilfe/<kapitel>` und `/hilfe/<kapitel>/<abschnitt>` als eine Route: Ein Sprung
 * innerhalb der Anleitung baut die Seite nicht neu auf, Suche und Leseposition bleiben erhalten.
 */
export function hilfePfad(segmente: UrlSegment[]): UrlMatchResult | null {
  const [erstes, kapitel, abschnitt] = segmente;
  if (erstes?.path !== 'hilfe' || segmente.length > 3) return null;
  return {
    consumed: segmente,
    posParams: { ...(kapitel && { kapitel }), ...(abschnitt && { abschnitt }) },
  };
}

export const HILFE_ROUTE: Route = {
  matcher: hilfePfad,
  title: 'Anleitung · HiorgWache',
  loadComponent: () => import('./hilfe-seite').then((modul) => modul.HilfeSeite),
};
