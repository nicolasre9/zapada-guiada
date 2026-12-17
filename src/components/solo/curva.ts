/*
 * La curva del solo: cinco partes que suben hasta el clímax y bajan en el
 * cierre. Port del dibujo de la app original, sin DOM, para poder probarlo.
 */
import { SECCIONES_SOLO, VUELTAS_POR_SECCION } from "@/core";

export const ALTO = 158;
const Y = (e: number) => 118 - e * 96;

export interface Zona {
  x: number;
  w: number;
  /** Centro, para el nombre. */
  m: number;
  nombre: string;
}

export interface Curva {
  zonas: Zona[];
  /** El trazo de la energía. */
  d: string;
  /** Puntos de la curva: [vueltas, energía]. */
  puntos: [number, number][];
  total: number;
}

const vueltas = (len: number) => VUELTAS_POR_SECCION[len ? 1 : 0];

export function curva(len: number, ancho: number): Curva {
  const L = vueltas(len);
  const total = L.reduce((a, b) => a + b, 0);
  const X = (v: number) => (v / total) * ancho;
  const zonas: Zona[] = [];
  const puntos: [number, number][] = [[0, 0.08]];
  let v = 0;
  L.forEach((n, i) => {
    zonas.push({
      x: X(v) + 1,
      w: X(n) - 2,
      m: X(v + n / 2),
      nombre: SECCIONES_SOLO[i].n,
    });
    puntos.push([v + n / 2, SECCIONES_SOLO[i].e]);
    v += n;
  });
  puntos.push([v, 0.04]);
  let d = `M0 ${Y(puntos[0][1])}`;
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1];
    const b = puntos[i];
    const c = X((a[0] + b[0]) / 2);
    d += `C${c} ${Y(a[1])} ${c} ${Y(b[1])} ${X(b[0])} ${Y(b[1])}`;
  }
  return { zonas, d, puntos, total };
}

/**
 * Dónde va el punto que sigue a la banda: progreso en vueltas desde el
 * comienzo (o desde la parte elegida, si se practica una sola).
 */
export function punto(
  c: Curva,
  ancho: number,
  len: number,
  progreso: number,
  practica: number | null,
) {
  const L = vueltas(len);
  let x = progreso;
  if (practica != null) {
    const o = L.slice(0, practica).reduce((a, b) => a + b, 0);
    x = o + (progreso % L[practica]);
  }
  x = Math.min(x, c.total);
  const P = c.puntos;
  let i = 1;
  while (i < P.length - 1 && P[i][0] < x) i++;
  const a = P[i - 1];
  const b = P[i];
  const t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  // el x de la bezier no es lineal: se busca el u que le corresponde
  let lo = 0;
  let hi = 1;
  let u = t;
  for (let k = 0; k < 14; k++) {
    u = (lo + hi) / 2;
    const fx = 3 * (1 - u) ** 2 * u * 0.5 + 3 * (1 - u) * u * u * 0.5 + u ** 3;
    if (fx < t) lo = u;
    else hi = u;
  }
  const y = u * u * (3 - 2 * u);
  return {
    cx: (x / c.total) * ancho,
    cy: Y(a[1] + (b[1] - a[1]) * y),
  };
}
