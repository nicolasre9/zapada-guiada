import type { Dificultad } from "./tipos";

/** Ajustes de cada nivel de dificultad (1 a 10): [notas, figuras, saltos, técnicas]. */
export const NIVELES_DIFICULTAD: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [1, 0, 1, 0],
  [2, 0, 1, 1],
  [2, 1, 1, 1],
  [2, 1, 2, 2],
  [3, 1, 2, 2],
  [3, 2, 2, 2],
  [4, 2, 2, 2],
  [4, 3, 3, 2],
  [5, 3, 3, 3],
  [5, 3, 4, 3],
];

/** Nombre de cada nivel (índice 1 a 10). */
export const NOMBRES_DIFICULTAD = [
  "",
  "Muy fácil",
  "Muy fácil",
  "Fácil",
  "Fácil",
  "Intermedia",
  "Intermedia",
  "Difícil",
  "Difícil",
  "Avanzada",
  "Avanzada",
] as const;

/** Parámetros finos de la dificultad: [clave, nombre, mínimo, máximo, nombres de cada valor]. */
export const PARAMETROS_DIFICULTAD = [
  [
    "n",
    "Notas por frase",
    1,
    5,
    ["", "Muy pocas", "Pocas", "Algunas", "Muchas", "Muchísimas"],
  ],
  [
    "f",
    "Figuras",
    0,
    3,
    [
      "Negras y corcheas",
      "Corcheas a contratiempo",
      "Con tresillos",
      "Con semicorcheas",
    ],
  ],
  [
    "j",
    "Distancia entre notas",
    1,
    4,
    ["", "Siempre vecinas", "Algún salto", "Saltos", "Saltos grandes"],
  ],
  ["t", "Técnicas", 0, 3, ["Ninguna", "Pocas", "Varias", "Todas las posibles"]],
] as const;

/**
 * Cuántas notas hay en el mapa para cada nivel (1 a 10): 0 tres, 1 cinco,
 * 2 pentatónica, 3 escala completa. El nivel 4, el inicial, va con cinco.
 */
export function nivelDelMapa(nivel: number): number {
  const n = Math.max(1, Math.min(10, nivel));
  return n <= 2 ? 0 : n <= 5 ? 1 : n <= 7 ? 2 : 3;
}

/** Ajustes finos para un nivel de dificultad (se acota a 1..10). */
export function dificultad(nivel: number): Dificultad {
  const [n, f, j, t] = NIVELES_DIFICULTAD[Math.max(1, Math.min(10, nivel)) - 1];
  return { n, f, j, t };
}
