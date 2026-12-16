/*
 * Enlaces entre notas: el recorrido de lo que se tocó, hacia dónde resuelve
 * cada tensión y qué notas conviene tocar después.
 */

export type Funcion = "r" | "c" | "t";

/** Una nota visible en el mástil. */
export interface NotaVisible {
  /** Índice en TODAS_LAS_NOTAS (cuerda y traste). */
  i: number;
  s: number;
  f: number;
  m: number;
  /** Función sobre el acorde que suena: reposo, color o tensión. */
  tipo: Funcion;
  /** Si no está en el mapa pero se muestra como destino de una tensión. */
  fantasma?: boolean;
  /** Se ve solo porque suena: no es parte del mapa. */
  fuera?: boolean;
}

export interface Toque {
  i: number;
  /** Segundos (reloj de la página). */
  t: number;
  tipo: Funcion;
}

export interface Tramo {
  de: number;
  a: number;
  /** 0 a 1: se desvanece con el tiempo. */
  vida: number;
  /** El tramo más nuevo (para animar su llegada). */
  ultimo: boolean;
  /** Segundos desde que se tocó la nota de llegada. */
  edad: number;
}

/**
 * Tramos del recorrido: une cada nota con la anterior si se tocaron con
 * menos de `pausa` segundos entre ellas. Se borran en `duracion` segundos.
 */
export function recorrido(
  toques: readonly Toque[],
  ahora: number,
  duracion = 7,
  pausa = 1.9,
): Tramo[] {
  const l: Tramo[] = [];
  for (let k = 1; k < toques.length; k++) {
    const a = toques[k - 1];
    const b = toques[k];
    if (b.t - a.t > pausa || a.i == b.i) continue;
    const edad = ahora - b.t;
    const vida = 1 - edad / duracion;
    if (vida <= 0) continue;
    l.push({ de: a.i, a: b.i, vida, ultimo: k == toques.length - 1, edad });
  }
  return l;
}

/** Índice de la nota un traste más abajo en la misma cuerda (o -1). */
const trasteAbajo = (n: { i: number; f: number }) => (n.f > 0 ? n.i - 1 : -1);

/**
 * Hacia dónde resuelve cada tensión: un traste más abajo en la misma cuerda,
 * si ese traste está a la vista.
 */
export function resoluciones(
  notas: readonly NotaVisible[],
  primerTraste: number,
): { de: number; a: number }[] {
  return notas
    .filter(
      (n) => n.tipo == "t" && !n.fantasma && !n.fuera && n.f > primerTraste,
    )
    .map((n) => ({ de: n.i, a: trasteAbajo(n) }));
}

/**
 * Notas sugeridas para después de `ultima`:
 * - si fue una tensión, su resolución;
 * - si no, los reposos (o si no hay, colores) más cercanos, sin repetir la
 *   misma nota, a no más de 3 trastes.
 * `reposos` permite pedir reposos de otro acorde (el que viene).
 */
export function sugeridas(
  ultima: NotaVisible | undefined,
  notas: readonly NotaVisible[],
  cuantas = 2,
  reposos?: ReadonlySet<number>,
): number[] {
  if (!ultima) return [];
  if (ultima.tipo == "t") {
    const a = trasteAbajo(ultima);
    if (notas.some((n) => n.i == a)) return [a];
  }
  const esReposo = (n: NotaVisible) =>
    reposos ? reposos.has(n.i) : n.tipo == "r";
  const cerca = notas.filter(
    (n) =>
      !n.fantasma &&
      !n.fuera &&
      n.i != ultima.i &&
      n.m != ultima.m &&
      Math.abs(n.f - ultima.f) <= 3,
  );
  const lugar = (n: NotaVisible) =>
    Math.abs(n.f - ultima.f) + Math.abs(n.s - ultima.s) * 0.9;
  const elegir = (l: NotaVisible[]) =>
    l
      .sort((a, b) => lugar(a) - lugar(b))
      .slice(0, cuantas)
      .map((n) => n.i);
  const r = elegir(cerca.filter(esReposo));
  return r.length ? r : elegir(cerca.filter((n) => n.tipo == "c"));
}
