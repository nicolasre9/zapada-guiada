/**
 * En qué parte de la vuelta estamos: en Frases (y en el solo por turnos) la
 * página toca dos compases y vos dos. null si no hay turnos.
 */
export function faseDe(
  modo: string,
  quien: string,
  progreso: number,
): { tuya: boolean; compas: number } | null {
  if (progreso < 0) return null;
  if (modo != "preg" && !(modo == "solo" && quien == "turno")) return null;
  return { tuya: progreso >= 32, compas: ((progreso >> 4) & 1) + 1 };
}
