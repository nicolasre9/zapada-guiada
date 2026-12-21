import type { NotaMastil } from "./tipos";

/** Cuerdas al aire en afinación estándar, de 1ª a 6ª (MIDI). */
export const AL_AIRE = [64, 59, 55, 50, 45, 40] as const;

/** Todas las notas del mástil hasta el traste 17. */
export const TODAS_LAS_NOTAS: NotaMastil[] = [];
for (let s = 1; s < 7; s++)
  for (let f = 0; f < 18; f++)
    TODAS_LAS_NOTAS.push({
      i: TODAS_LAS_NOTAS.length,
      s,
      f,
      m: AL_AIRE[s - 1] + f,
    });

/** Zonas del mástil donde se mueven las frases: [primer traste, último traste]. */
export const ZONAS: readonly (readonly [number, number])[] = [
  [0, 3],
  [3, 6],
  [5, 8],
  [7, 10],
  [9, 12],
  [12, 15],
  [14, 17],
];

/**
 * Cuánto mástil se ve: [primer traste, último traste]. Cada rango entra al
 * menos tres zonas enteras, para que las frases y el solo puedan moverse.
 */
export const RANGOS = {
  todo: [0, 17],
  abajo: [0, 8],
  medio: [3, 12],
  arriba: [7, 17],
} as const;
export type Rango = keyof typeof RANGOS;

/** Nota más grave que se usa en una zona (evita las cuerdas graves al aire). */
export const piso = (ultimoTraste: number) => (ultimoTraste < 5 ? 47 : 54);

/** Copia ordenada de grave a agudo. */
export const porAltura = <T extends { m: number }>(l: readonly T[]): T[] =>
  [...l].sort((a, b) => a.m - b.m);

/**
 * Las zonas elegidas en Ajustes: "todo" (null) o una o varias separadas por
 * coma ("3" o "3,4"), sin repetidas y en orden.
 */
export function zonasElegidas(zona: string): number[] | null {
  if (zona == "todo") return null;
  const l = [
    ...new Set(
      zona
        .split(",")
        .map(Number)
        .filter((z) => Number.isInteger(z) && z >= 0 && z < ZONAS.length),
    ),
  ].sort((a, b) => a - b);
  return l.length ? l : null;
}

/** Al revés: la lista de zonas como se guarda ("todo" si no hay ninguna). */
export const textoDeZonas = (l: readonly number[]) =>
  l.length ? [...new Set(l)].sort((a, b) => a - b).join(",") : "todo";
