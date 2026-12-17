/*
 * Dónde se tocó una nota que llegó por el micrófono. El micrófono solo oye la
 * altura, y la misma altura está en varias cuerdas: se elige la posición más
 * creíble según dónde viene tocando la mano.
 *
 * - La mano se ubica con las últimas notas (no solo la última): su centro, más
 *   pesado hacia lo más reciente, y la caja de trastes que vienen usando.
 * - Se prefiere quedarse en esa caja (como mínimo de 4 trastes): cambiar de
 *   posición cuesta, así que solo se cambia si la nota no entra.
 * - Las cuerdas al aire entran en cualquier caja cerca de la cejuela.
 * - Se prefieren las notas que muestra el mapa (respeta la zona elegida).
 * - Sin notas recientes, la referencia es la 3ª cuerda, traste 7.
 */

export interface Posicion {
  /** Cuerda, de 1 (aguda) a 6 (grave). */
  s: number;
  /** Traste, 0 al aire. */
  f: number;
}

export interface NotaOida extends Posicion {
  /** Cuándo se tocó, en segundos. */
  t: number;
}

/** Cuánto tiempo (s) cuenta una nota para saber dónde está la mano. */
export const MEMORIA_DE_LA_MANO = 8;

interface Mano {
  centro: number;
  desde: number;
  hasta: number;
  cuerda: number;
}

const SIN_HISTORIA: Mano = { centro: 7, desde: 5, hasta: 9, cuerda: 3 };

/** Dónde está la mano según las últimas notas. */
export function mano(recientes: readonly NotaOida[], ahora: number): Mano {
  const r = recientes.filter((x) => ahora - x.t < MEMORIA_DE_LA_MANO).slice(-5);
  if (!r.length) return SIN_HISTORIA;
  const pisadas = r.filter((x) => x.f > 0);
  const cuerda = r[r.length - 1].s;
  // solo cuerdas al aire: la mano está junto a la cejuela
  if (!pisadas.length) return { centro: 2, desde: 0, hasta: 4, cuerda };
  let suma = 0;
  let pesos = 0;
  pisadas.forEach((x, k) => {
    const p = k + 1; // lo más reciente pesa más
    suma += x.f * p;
    pesos += p;
  });
  const centro = suma / pesos;
  const ultimas = pisadas.slice(-4).map((x) => x.f);
  let desde = Math.min(...ultimas);
  let hasta = Math.max(...ultimas);
  // una mano abarca al menos cuatro trastes
  if (hasta - desde < 3) {
    const falta = 3 - (hasta - desde);
    desde -= falta / 2;
    hasta += falta / 2;
  }
  return { centro, desde, hasta, cuerda };
}

/** Lo que cuesta, para la mano, tocar en una posición (más bajo es mejor). */
export function costo(p: Posicion, m: Mano, enMapa: boolean) {
  const fuera =
    p.f == 0
      ? Math.max(0, m.desde - 1) // al aire: gratis si la mano está junto a la cejuela
      : Math.max(0, m.desde - p.f, p.f - m.hasta);
  const lejos = p.f == 0 ? Math.max(0, m.centro - 2) : Math.abs(p.f - m.centro);
  return (
    fuera * 1.5 +
    lejos * 0.35 +
    Math.abs(p.s - m.cuerda) * 0.25 +
    (enMapa ? 0 : 2) +
    // trastes altos en las cuerdas graves se usan poco
    Math.max(0, p.f - 11) * (p.s - 1) * 0.35
  );
}

/**
 * Elige entre las posiciones posibles de una misma altura la que más
 * probablemente se tocó.
 */
export function ubicarNota<P extends Posicion>(
  candidatas: readonly P[],
  recientes: readonly NotaOida[],
  ahora: number,
  enMapa: (p: P) => boolean = () => true,
): P | undefined {
  const m = mano(recientes, ahora);
  let mejor: P | undefined;
  let menor = Infinity;
  for (const p of candidatas) {
    const c = costo(p, m, enMapa(p));
    if (c < menor) {
      menor = c;
      mejor = p;
    }
  }
  return mejor;
}
