import type { Azar } from "../azar";

/** Un ritmo: lista de [inicio, duración] en semicorcheas. */
export type Ritmo = [number, number][];

/** Cantidad de notas buscada para cada nivel de "Cantidad de notas" (1 a 5). */
export const NOTAS_POR_NIVEL = [0, 3, 5, 7, 10, 14] as const;

const q3 = 4 / 3;
type Celda = ["H"] | ["R"] | [number, number][];
/**
 * Celdas de un tiempo para cada nivel de "Figuras":
 * H prolonga la nota anterior, R es silencio, si no [inicio, duración].
 */
const CELDAS: Celda[][] = [
  [
    ["H"],
    ["R"],
    [[0, 4]],
    [[0, 4]],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 2],
      [2, 2],
    ],
  ],
  [
    ["H"],
    ["R"],
    [[2, 2]],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 2],
      [2, 2],
    ],
    [[0, 4]],
  ],
  [
    ["H"],
    [[2, 2]],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, q3],
      [q3, q3],
      [2 * q3, q3],
    ],
    [
      [0, q3],
      [q3, q3],
      [2 * q3, q3],
    ],
    [[0, 4]],
  ],
  [
    ["H"],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, q3],
      [q3, q3],
      [2 * q3, q3],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
    [
      [0, 2],
      [2, 1],
      [3, 1],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 2],
    ],
  ],
];

/**
 * Ritmos hechos a mano para el nivel de figuras 1. El 7 es especial: repite
 * las dos primeras notas (pregunta corta con eco). Se comparan por referencia.
 */
export const RITMOS_FIJOS: Ritmo[] = [
  [
    [0, 6],
    [6, 2],
    [8, 14],
  ],
  [
    [4, 2],
    [6, 2],
    [8, 6],
    [16, 10],
  ],
  [
    [0, 4],
    [4, 2],
    [6, 8],
    [18, 2],
    [20, 8],
  ],
  [
    [2, 2],
    [4, 2],
    [6, 2],
    [8, 8],
    [20, 2],
    [22, 8],
  ],
  [
    [0, 8],
    [12, 2],
    [14, 2],
    [16, 12],
  ],
  [
    [0, 3],
    [3, 3],
    [6, 2],
    [8, 6],
    [16, 3],
    [19, 3],
    [22, 8],
  ],
  [
    [6, 2],
    [8, 2],
    [10, 2],
    [12, 4],
    [16, 12],
  ],
  [
    [0, 2],
    [2, 6],
    [8, 2],
    [10, 6],
    [16, 2],
    [18, 10],
  ],
];

/** Saltos posibles entre notas para cada nivel de "Distancia entre notas". */
export const SALTOS: readonly (readonly number[])[] = [
  [],
  [-1, -1, 1, 1, 1, 0],
  [-2, -1, -1, -1, 1, 1, 1, 2, 0],
  [-3, -2, -2, -1, -1, 1, 1, 2, 2, 3],
  [-4, -3, -2, -1, 1, 2, 3, 4],
];

/**
 * Un ritmo de dos compases: una celda por tiempo, a veces repetida para que
 * tenga motivo, y una nota final larga con aire. Busca acercarse a n notas.
 * `fin` fija dónde cae la nota final.
 */
export function ritmo(azar: Azar, n: number, f: number, fin?: number): Ritmo {
  let mejor: Ritmo | undefined;
  let me = 99;
  for (let t = 0; t < 40; t++) {
    const F =
      fin ||
      azar.elegir(n > 8 ? [20, 24] : n > 5 ? [16, 20] : [12, 16, 16, 20]);
    const l: Ritmo = [];
    const cs: Celda[] = [];
    for (let i = 0; i < F / 4; i++) {
      const c =
        i > 1 && azar.siguiente() < 0.5 ? cs[i - 2] : azar.elegir(CELDAS[f]);
      cs.push(c);
      if (c[0] == "H") {
        const z = l[l.length - 1];
        if (z && z[0] + z[1] > i * 4 - 0.01) z[1] += 4;
      } else if (c[0] != "R")
        for (const [b, d] of c as [number, number][]) l.push([i * 4 + b, d]);
    }
    if (!l.length) continue;
    l.push([F, Math.min(31 - F, 14)]);
    const e = Math.abs(l.length - n) + azar.siguiente() * 0.6;
    if (e < me) {
      me = e;
      mejor = l;
    }
  }
  return mejor!;
}

/** Diez ritmos candidatos. */
export const ritmos = (azar: Azar, n: number, f: number, fin?: number) =>
  Array.from({ length: 10 }, () => ritmo(azar, n, f, fin));
