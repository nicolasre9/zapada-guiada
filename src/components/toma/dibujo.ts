/*
 * Geometría de la tablatura de una toma: renglones de uno a cuatro compases
 * (según el ancho), el acorde arriba de cada compás que cambia, cada nota en
 * su cuerda y las marcas de las técnicas. Sin DOM, para poder probarlo.
 */
import type { Autor, NotaToma, Toma } from "@/core";
import { onda, type Caja, type Marca, type Rotulo } from "../tablatura/dibujo";

/** Alto de cada renglón (viewBox). */
export const ALTO_RENGLON = 150;
/** Ancho mínimo de un compás: con menos, el renglón lleva uno menos. */
const ANCHO_DE_COMPAS = 210;
/** Margen de cada compás antes de la primera semicorchea y después de la última. */
const ANTES = 14;
const DESPUES = 6;
/** En la vista corrida, cuánto ocupa cada compás. */
const ANCHO_CORRIDO = 180;
/**
 * En una sola fila (la tablatura flotante) cada semicorchea ocupa lo mismo,
 * también al cambiar de compás: así se desplaza pareja mientras suena.
 */
const ANCHO_DE_FILA = 288;
const ANTES_EN_FILA = 12;
/** Dónde cae la semicorchea b (con fracción) en la fila. */
export const xEnFila = (b: number) =>
  1 + ANTES_EN_FILA + (b * ANCHO_DE_FILA) / 16;
/** Dónde empieza el compás k en la fila. */
export const xDelCompas = (k: number) => k * ANCHO_DE_FILA;

/** Altura de la línea de los acordes y de los números de compás. */
export const Y_CIFRADO = 17;
export const Y_NUMERO = 142;

/** La línea de la cuerda s (1 la aguda). */
export const lineaDe = (s: number) => 46 + (s - 1) * 16;

/** Media caja de una nota: más ancha si el traste tiene dos cifras. */
const media = (e: NotaToma) => (e.f > 9 && !e.mu ? 11 : 8);

/** Cuánto sube un bend, para el rótulo. */
const SUBIDAS: Record<number, string> = { 1: "½", 2: "1", 3: "1½" };

export interface CompasDibujado {
  /** Compás de la toma (desde 0). */
  k: number;
  /** Dónde empieza y cuánto mide. */
  x: number;
  w: number;
  /** El acorde, si cambia (o es el primero del renglón). */
  cifrado: string | null;
}

export interface NotaTomaDibujada {
  /** Índice en las notas de la toma. */
  i: number;
  x: number;
  y: number;
  de: Autor;
  caja: Caja;
}

export interface Renglon {
  /** El primer compás del renglón. */
  desde: number;
  compases: CompasDibujado[];
  notas: NotaTomaDibujada[];
  marcas: Marca[];
  rotulos: Rotulo[];
}

export interface DibujoToma {
  ancho: number;
  /** Cuántos compases tiene la toma. */
  compases: number;
  /** Sin compases ni acordes: un solo renglón que se desplaza. */
  corrida: boolean;
  porRenglon: number;
  /** Margen de cada compás antes de la primera semicorchea y después de la última. */
  antes: number;
  despues: number;
  cuerdas: number[];
  renglones: Renglon[];
}

/** Cuántos compases entran en un renglón de este ancho (de 1 a 4). */
export const compasesPorRenglon = (ancho: number) =>
  Math.max(1, Math.min(4, Math.floor((ancho - 2) / ANCHO_DE_COMPAS)));

/** Dónde cae la semicorchea b (con fracción) dentro de su renglón. */
function posicion(
  b: number,
  {
    ancho,
    porRenglon,
    antes,
    despues,
  }: Pick<DibujoToma, "ancho" | "porRenglon" | "antes" | "despues">,
) {
  const W = (ancho - 2) / porRenglon;
  const c = Math.floor(b / 16);
  const r = Math.floor(c / porRenglon);
  const j = c - r * porRenglon;
  const q = b - c * 16;
  return { r, x: 1 + j * W + antes + (q * (W - antes - despues)) / 16 };
}

/**
 * Dónde va la línea que sigue lo que suena: renglón y x, para la semicorchea
 * k de la toma (con fracción).
 */
export function lugarDe(d: DibujoToma, k: number) {
  if (!d.renglones.length || k < 0) return null;
  const { r, x } = posicion(k, d);
  return r < d.renglones.length ? { renglon: r, x } : null;
}

/**
 * Dónde va el cursor (la semicorchea b, o el final de la toma para agregar
 * después de la última nota).
 */
export function lugarDelCursor(d: DibujoToma, b: number) {
  const fin = d.compases * 16;
  if (b < fin) return lugarDe(d, b);
  const l = lugarDe(d, fin - 1);
  if (!l) return null;
  const W = (d.ancho - 2) / d.porRenglon;
  return { renglon: l.renglon, x: l.x + (W - d.antes - d.despues) / 16 };
}

/**
 * Qué semicorchea y qué cuerda hay en el punto (x, y) del renglón r: para
 * poner el cursor donde se toca. Después del último compás, el final de la
 * toma (para agregar al final).
 */
export function puntoDe(d: DibujoToma, r: number, x: number, y: number) {
  const R = d.renglones[r];
  if (!R) return null;
  const W = (d.ancho - 2) / d.porRenglon;
  const j = Math.max(
    0,
    Math.min(R.compases.length - 1, Math.floor((x - 1) / W)),
  );
  const ultimo = R.desde + j == d.compases - 1;
  const q = Math.max(
    0,
    Math.min(
      ultimo ? 16 : 15,
      Math.round(((x - 1 - j * W - d.antes) * 16) / (W - d.antes - d.despues)),
    ),
  );
  const s = Math.max(1, Math.min(6, Math.round((y - lineaDe(1)) / 16) + 1));
  return { b: (R.desde + j) * 16 + q, s };
}

/**
 * La toma dibujada en renglones. `cifrado(k)` es el nombre del acorde del
 * compás k de la toma. Corrida, va en un solo renglón, sin acordes (el
 * componente tampoco dibuja las barras de compás). En `fila` también es un
 * solo renglón, con sus compases y acordes, del largo de la toma.
 */
export function dibujarToma(
  t: Pick<Toma, "compases" | "notas">,
  disponible: number,
  cifrado: (k: number) => string,
  corrida = false,
  fila = false,
): DibujoToma {
  // corrida: todo en un renglón, más ancho que la pantalla si hace falta
  const ancho = fila
    ? 2 + t.compases * ANCHO_DE_FILA
    : corrida
      ? Math.max(disponible, 2 + t.compases * ANCHO_CORRIDO)
      : disponible;
  const porRenglon = corrida || fila ? t.compases : compasesPorRenglon(ancho);
  const W = (ancho - 2) / porRenglon;
  const d: DibujoToma = {
    ancho,
    compases: t.compases,
    corrida,
    porRenglon,
    antes: fila ? ANTES_EN_FILA : ANTES,
    despues: fila ? -ANTES_EN_FILA : DESPUES,
    cuerdas: [1, 2, 3, 4, 5, 6].map(lineaDe),
    renglones: [],
  };
  for (let k = 0; k < t.compases; k += porRenglon) {
    const compases: CompasDibujado[] = [];
    for (let j = 0; j < porRenglon && k + j < t.compases; j++) {
      const c = cifrado(k + j);
      compases.push({
        k: k + j,
        x: 1 + j * W,
        w: W,
        cifrado: corrida ? null : j == 0 || c != cifrado(k + j - 1) ? c : null,
      });
    }
    d.renglones.push({
      desde: k,
      compases,
      notas: [],
      marcas: [],
      rotulos: [],
    });
  }
  const X = (b: number) => posicion(b, d);
  /** El final del compás en que suena la nota: más allá no se dibuja. */
  const finDelCompas = (b: number) => X(Math.floor(b / 16) * 16 + 16).x;

  const notas = t.notas;
  /** La nota anterior en la misma cuerda, de cada una. */
  const anterior: (number | null)[] = notas.map(() => null);
  {
    const ultima = new Map<number, number>();
    notas.forEach((e, i) => {
      anterior[i] = ultima.get(e.s) ?? null;
      ultima.set(e.s, i);
    });
  }
  /** Si la nota tiene palm mute (y suena: las mudas no lo llevan). */
  const conPM = (e?: NotaToma) => !!e && !!e.pm && !e.mu;

  notas.forEach((e, i) => {
    const { r, x } = X(e.b);
    const R = d.renglones[r];
    if (!R) return;
    const y = lineaDe(e.s);
    const bw = media(e);
    R.notas.push({
      i,
      x,
      y,
      de: e.de,
      caja: {
        x: x - bw,
        y: y - 9,
        w: bw * 2,
        rx: Math.min(5, bw / 2),
        texto: e.mu ? "x" : e.f,
        ty: y + 5.5,
      },
    });

    // la llegada: desde la nota anterior de la cuerda (o el borde del renglón)
    const a = anterior[i];
    if (e.t && a != null) {
      const q = notas[a];
      const desde = X(q.b);
      const ax = desde.r == r ? desde.x + 9 : 4;
      const zx = x - 9;
      const m = (ax + zx) / 2;
      if (e.t == "s") {
        const sube = q.f < e.f;
        R.marcas.push({
          d: `M${ax + 1} ${y + (sube ? 5 : -5)}L${zx - 1} ${y + (sube ? -5 : 5)}`,
        });
      } else {
        R.marcas.push({
          d: `M${ax - 5} ${y - 10}Q${m} ${y - 20} ${zx + 5} ${y - 10}`,
        });
        R.rotulos.push({ x: m, y: y - 17, texto: e.t });
      }
    }

    if (e.x == "b") {
      R.marcas.push({
        d: `M${x + 10} ${y}C${x + 20} ${y} ${x + 22} ${y - 6} ${x + 22} ${y - 15}M${x + 17} ${y - 11}l5 -6l5 6`,
      });
      R.rotulos.push({
        x: x + 22,
        y: y - 21,
        texto: SUBIDAS[e.sube ?? 2] ?? "1",
      });
    }
    if (e.x == "v") {
      const xe = Math.min(X(e.b + e.d).x, finDelCompas(e.b)) - 12;
      if (xe - x > 26)
        R.marcas.push({ d: onda(x + 12, y, Math.min(70, xe - x - 12)) });
      else R.marcas.push({ d: onda(x + 12, y + 9, 14) });
    }

    // palm mute: el rótulo en la primera de cada grupo y una línea hasta la última
    if (conPM(e) && !conPM(notas[i - 1])) {
      let j = i;
      while (conPM(notas[j + 1]) && X(notas[j + 1].b).r == r) j++;
      R.rotulos.push({ x, y: 33, texto: "PM" });
      if (j > i)
        R.marcas.push({
          d: `M${x + 14} 29H${X(notas[j].b).x + 8}v5`,
          punteada: true,
        });
    }
  });
  return d;
}
