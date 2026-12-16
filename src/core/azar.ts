/**
 * Generador de números al azar con semilla (mulberry32).
 * Con la misma semilla da siempre la misma secuencia: sirve para tests
 * reproducibles y, más adelante, para compartir una frase con un link.
 */
export interface Azar {
  readonly semilla: number;
  /** Número en [0, 1), como Math.random(). */
  siguiente(): number;
  /** Un elemento al azar de la lista. */
  elegir<T>(lista: readonly T[]): T;
}

export function crearAzar(
  semilla: number = (Math.random() * 2 ** 32) >>> 0,
): Azar {
  let a = semilla >>> 0;
  const siguiente = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    semilla,
    siguiente,
    elegir: (lista) => lista[(siguiente() * lista.length) | 0],
  };
}
