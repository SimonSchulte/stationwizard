import { BreakpointObserver } from '@angular/cdk/layout';
import { inject, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/** Bis zu dieser Breite gilt die Handy-Darstellung (dieselbe Grenze wie in den LESS-Dateien). */
const SCHMAL = '(max-width: 780px)';

/**
 * Ist der Bildschirm schmal? Nur für Unterschiede im Verhalten gedacht (Tippen öffnet statt
 * auszuwählen); reine Darstellung gehört in eine Medienabfrage. Im Injektionskontext aufrufen.
 */
export function schmalerBildschirm(): Signal<boolean> {
  const beobachter = inject(BreakpointObserver);
  return toSignal(beobachter.observe(SCHMAL).pipe(map((zustand) => zustand.matches)), {
    initialValue: beobachter.isMatched(SCHMAL),
  });
}
