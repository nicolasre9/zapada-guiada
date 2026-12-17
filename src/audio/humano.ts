/*
 * Que la batería toque como una persona y no como una máquina: cada golpe se
 * corre unos milisegundos y cambia un poco de fuerza, los tiempos fuertes
 * pesan más que los débiles, y entre golpes del redoblante aparecen golpes
 * fantasma (muy suaves).
 */

export type Pieza = "bombo" | "caja" | "hat";

export interface Matiz {
  /** Corrimiento en segundos (positivo: después del tiempo). */
  dt: number;
  /** Factor de fuerza, alrededor de 1. */
  v: number;
}

/** Cuánto se corre cada pieza como máximo, en segundos. */
const SUELTO: Record<Pieza, number> = { bombo: 0.004, caja: 0.005, hat: 0.007 };
/** El redoblante va apenas atrás del tiempo: le da peso. */
const ATRAS: Record<Pieza, number> = { bombo: 0, caja: 0.004, hat: 0.001 };

/** Peso del paso i (0–15, en semicorcheas) dentro del compás. */
export function peso(i: number) {
  if (i % 8 == 0) return 1; // 1 y 3
  if (i % 4 == 0) return 0.94; // 2 y 4
  if (i % 2 == 0) return 0.84; // corcheas
  return 0.72; // semicorcheas
}

/**
 * El matiz de un golpe. `azar` devuelve un número en [0, 1); `suelto` (0–1)
 * dice cuánto se aleja de la máquina.
 */
export function matiz(
  pieza: Pieza,
  i: number,
  azar: () => number = Math.random,
  suelto = 1,
): Matiz {
  const r = () => azar() * 2 - 1;
  const dt = (ATRAS[pieza] + r() * SUELTO[pieza]) * suelto;
  // el hat sigue el pulso; bombo y caja casi siempre van fuerte
  const base = pieza == "hat" ? peso(i) : 0.9 + 0.1 * peso(i);
  const v = base * (1 + r() * 0.08 * suelto);
  return { dt, v };
}

/**
 * ¿Va un golpe fantasma del redoblante en el paso i? Solo en semicorcheas
 * sueltas, sin redoblante cerca, y no en todos los géneros (`cuanto` 0–1).
 */
export function fantasma(
  caja: string,
  i: number,
  cuanto: number,
  azar: () => number = Math.random,
) {
  if (!cuanto || i % 2 == 0) return false;
  const ocupado = (k: number) => k >= 0 && k < 16 && caja[k] != ".";
  if (ocupado(i) || ocupado(i - 1) || ocupado(i + 1)) return false;
  return azar() < 0.22 * cuanto;
}
