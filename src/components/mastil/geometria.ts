/*
 * Geometría del mástil en perspectiva: un plano visto desde arriba y de
 * frente, con la 6ª cuerda cerca (abajo) y la 1ª lejos (arriba).
 *
 * - u: posición a lo largo del mástil, de 0 (primer traste visible) a 1.
 * - z: profundidad, de 0 (6ª cuerda) a 1 (1ª cuerda).
 */

export interface Vista {
  ancho: number;
  alto: number;
  primerTraste: number;
  ultimoTraste: number;
  /** Cuánto se achica lo lejano: 0 sin perspectiva, 0.5 muy marcada. */
  profundidad: number;
  zurdo?: boolean;
  /**
   * Lo que tapa la cabecera desde arriba, en px: la 1ª cuerda baja para
   * quedar debajo (si no, va donde le toca).
   */
  techo?: number;
}

export interface Punto {
  x: number;
  y: number;
  /** Escala de lo que está en ese punto (1 en la 6ª cuerda). */
  escala: number;
}

/** Variantes de cómo se ven el mástil y sus discos. */
export const VARIANTES = {
  plana: {
    nombre: "Plana",
    detalle: "Como siempre: discos de frente, perspectiva leve.",
    profundidad: 0.024,
    /** Alto de la elipse del disco respecto de su ancho (1 = círculo). */
    acostado: 1,
    /** Canto del disco en píxeles (a escala 1). */
    canto: 0,
  },
  acostada: {
    nombre: "Acostada",
    detalle: "Discos apoyados sobre el mástil, con canto y sombra.",
    profundidad: 0.22,
    acostado: 0.62,
    canto: 4,
  },
  profunda: {
    nombre: "Profunda",
    detalle: "Más perspectiva: el mástil se aleja hacia la 1ª cuerda.",
    profundidad: 0.42,
    acostado: 0.48,
    canto: 6,
  },
} as const;
export type VarianteId = keyof typeof VARIANTES;

/*
 * Dónde cae el mástil en el lienzo (fracciones del alto y del ancho). Arriba
 * queda el cielo; el centro está un poco corrido para dejar lugar a los
 * nombres de las cuerdas.
 */
const ARRIBA = 0.385;
const ABAJO = 0.875;
const CENTRO = 0.515;
const LARGO = 0.9;

/** Lo más abajo que puede bajar la 1ª cuerda, para que el mástil no se aplaste. */
const ARRIBA_MAXIMO = 0.6;
/** Aire entre lo que tapa la cabecera y el centro de la 1ª cuerda, en px. */
const AIRE = 20;

/** La altura (en px) de la 1ª cuerda: su lugar, o debajo de la cabecera. */
export function alturaDeLaPrimera(v: Vista): number {
  const propia = v.alto * ARRIBA;
  if (!v.techo) return propia;
  return Math.min(Math.max(propia, v.techo + AIRE), v.alto * ARRIBA_MAXIMO);
}

/** u de un traste (el centro del espacio entre dos trastes). */
export const uDeTraste = (f: number, v: Vista) =>
  (f - v.primerTraste + 0.5) / (v.ultimoTraste - v.primerTraste + 1);

/** z de una cuerda (1 a 6). */
export const zDeCuerda = (s: number) => (6 - s) / 5;

/** Escala de lo que está a profundidad z. */
export const escalaEn = (z: number, profundidad: number) =>
  1 / (1 + profundidad * z * 2);

/** Altura relativa (0 abajo, 1 arriba) de la profundidad z: lo lejano se comprime. */
export function alturaEn(z: number, k: number) {
  if (k < 1e-4) return z;
  return Math.log1p(k * 2 * z) / Math.log1p(k * 2);
}

/** Pasa un punto del mástil (u, z) a la pantalla. */
export function proyectar(u: number, z: number, v: Vista): Punto {
  const escala = escalaEn(z, v.profundidad);
  const uu = v.zurdo ? 1 - u : u;
  return {
    x:
      v.ancho * ((v.zurdo ? 1 - CENTRO : CENTRO) + (uu - 0.5) * LARGO * escala),
    y:
      v.alto * ABAJO -
      (v.alto * ABAJO - alturaDeLaPrimera(v)) * alturaEn(z, v.profundidad),
    escala,
  };
}

/** Dónde va una nota (cuerda s, traste f). */
export const posicionDeNota = (n: { s: number; f: number }, v: Vista) =>
  proyectar(uDeTraste(n.f, v), zDeCuerda(n.s), v);

/**
 * El primer y el último traste que se ven enteros cuando el mástil se
 * desliza: los que caen entre x = desde y desde + ancho, con un margen por el
 * borde desvanecido. null si no se ve ninguno.
 */
export function trastesALaVista(
  v: Vista,
  desde: number,
  ancho: number,
  margen = 20,
): [number, number] | null {
  let a: number | null = null;
  let b = 0;
  for (let f = v.primerTraste; f <= v.ultimoTraste; f++) {
    // en la 6ª cuerda, donde está la regla con los números
    const { x } = posicionDeNota({ s: 6, f }, v);
    if (x < desde + margen || x > desde + ancho - margen) continue;
    a ??= f;
    b = f;
  }
  return a == null ? null : [a, b];
}

/** El ancho mínimo del mástil: si la pantalla es más angosta, se desliza. */
export const anchoMinimo = (nf: number) => nf * (nf > 10 ? 63 : 70);

/**
 * Ancho de la columna propia de los nombres de las cuerdas, cuando no entran
 * al costado de las notas.
 */
export const CANAL = 52;

/** Hasta dónde llegan los nombres de las cuerdas sin columna propia. */
const NOMBRES = 64;

/**
 * Si los nombres de las cuerdas necesitan columna propia (la vista con todo
 * el ancho): cuando el mástil se desliza, porque las notas pasarían por
 * debajo, o cuando la nota más a la izquierda (en la 6ª, la más ancha) los
 * tocaría.
 */
export function necesitaCanal(v: Vista): boolean {
  const nf = v.ultimoTraste - v.primerTraste + 1;
  if (anchoMinimo(nf) > v.ancho) return true;
  const x = Math.min(
    posicionDeNota({ s: 6, f: v.primerTraste }, v).x,
    posicionDeNota({ s: 6, f: v.ultimoTraste }, v).x,
  );
  // 22: medio botón de una nota (44 px para el dedo)
  return x - 22 < NOMBRES;
}

/**
 * La nota más cercana a un punto (por ejemplo, donde apoyó el dedo), entre
 * sus centros. Las zonas táctiles se pisan: así gana la del disco más cerca,
 * y no la que quedó arriba.
 */
export function masCercana(
  centros: Iterable<{ i: number; x: number; y: number }>,
  x: number,
  y: number,
): number | null {
  let mejor: number | null = null;
  let d = Infinity;
  for (const c of centros) {
    const e = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (e < d) {
      d = e;
      mejor = c.i;
    }
  }
  return mejor;
}

/**
 * Punto de control de un arco entre dos notas: sube más cuanto más lejos
 * están, como un salto.
 */
type XY = { x: number; y: number };

export function controlDeArco(p: XY, q: XY, altura = 1) {
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  return {
    x: (p.x + q.x) / 2,
    y: Math.min(p.y, q.y) - (14 + d * 0.28) * altura,
  };
}

/** Punto en una curva cuadrática (p, c, q) en t de 0 a 1. */
export function enCurva(
  p: { x: number; y: number },
  c: { x: number; y: number },
  q: { x: number; y: number },
  t: number,
) {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const e = t * t;
  return { x: a * p.x + b * c.x + e * q.x, y: a * p.y + b * c.y + e * q.y };
}
