/*
 * Con qué dedo se pisa cada nota: 1 índice, 2 medio, 3 anular, 4 meñique y 0
 * para una cuerda al aire. La regla es la de siempre, un dedo por traste: la
 * mano se para en un traste (el del índice) y alcanza ese y los tres que
 * siguen; estirándose, uno más para cada lado. Para lo que queda más lejos
 * hay que mover la mano, así que no se dice ningún dedo.
 */

/** Cuántos trastes alcanza la mano sin moverse. */
const ALCANCE = 4;
/** Dónde se para la mano si todavía no se tocó nada. */
const TRASTE_COMODO = 5;

/** El dedo (0 a 4) para el traste f con el índice en el traste `mano`, o null. */
export function dedoDe(f: number, mano: number): number | null {
  if (f == 0) return 0;
  const k = f - mano;
  if (k < -1 || k > ALCANCE) return null;
  return Math.min(4, Math.max(1, k + 1));
}

/** El mejor lugar para la mano entre `desde` y `hasta`: donde más notas alcanza. */
function mejorLugar(
  desde: number,
  hasta: number,
  trastes: readonly number[],
  cerca: number,
) {
  let mejor = desde;
  let puntos = -Infinity;
  for (let p = desde; p <= hasta; p++) {
    const alcanza = trastes.filter((f) => f >= p && f < p + ALCANCE).length;
    // a igual cantidad, lo que menos se mueve
    const x = alcanza - Math.abs(p - cerca) * 0.1;
    if (x > puntos) {
      puntos = x;
      mejor = p;
    }
  }
  return mejor;
}

/** Dónde conviene pararse para empezar, con las notas del mapa (sus trastes). */
export const manoInicial = (trastes: readonly number[]) =>
  mejorLugar(TRASTE_COMODO - 2, TRASTE_COMODO + 2, trastes, TRASTE_COMODO);

/**
 * Dónde queda la mano al tocar el traste f: si lo alcanza no se mueve (una
 * cuerda al aire nunca la mueve); si no, va adonde alcance más notas del mapa.
 */
export const moverMano = (
  mano: number,
  f: number,
  trastes: readonly number[],
) =>
  f == 0 || (f >= mano && f < mano + ALCANCE)
    ? mano
    : mejorLugar(Math.max(1, f - ALCANCE + 1), f, trastes, mano);

/**
 * Dónde se para la mano para una frase que sale de una zona del mástil, o
 * null si la zona no entra en una mano.
 */
export function manoDeZona(trastes: readonly number[]): number | null {
  const pisadas = trastes.filter((f) => f > 0);
  if (!pisadas.length) return null;
  const desde = Math.min(...pisadas);
  return Math.max(...pisadas) - desde <= ALCANCE ? desde : null;
}
