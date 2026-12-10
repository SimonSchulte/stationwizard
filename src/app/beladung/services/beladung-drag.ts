/**
 * Datentyp des Ziehens eines Wagens im Beladungs-Editor (natives Drag and drop, nur Desktop): Die Wagenliste und die
 * Wagenfelder im Grundriss legen die Wagen-Id unter diesem Typ ab; die Stellplätze und die Zeilen der Wagenliste
 * erkennen daran, dass ein Wagen gezogen wird. Die Auswahlfelder bleiben der Weg per Tastatur.
 */
export const WAGEN_DRAG_TYP = 'application/x-stationwizard-wagen';

/** Zieht der Browser gerade einen Wagen? (Beim Darüberfahren sind nur die Typen lesbar, nicht der Inhalt.) */
export function zieht(ereignis: DragEvent): boolean {
  return ereignis.dataTransfer?.types.includes(WAGEN_DRAG_TYP) ?? false;
}

/** Legt die Wagen-Id für das Ziehen ab. */
export function beginneZiehen(ereignis: DragEvent, wagenId: string): void {
  if (!ereignis.dataTransfer) return;
  ereignis.dataTransfer.setData(WAGEN_DRAG_TYP, wagenId);
  ereignis.dataTransfer.effectAllowed = 'move';
}

/** Die gezogene Wagen-Id, oder `null`, wenn kein Wagen abgelegt wird. */
export function gezogenerWagen(ereignis: DragEvent): string | null {
  const id = ereignis.dataTransfer?.getData(WAGEN_DRAG_TYP);
  return id ? id : null;
}
