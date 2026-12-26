/*
 * Lo que se guarda de lo creado dentro del estado de la zapada: las frases
 * favoritas (`frs`, son pocas notas), los riffs (`rfs`) y las canciones
 * propias (`mis`), con su lectura a prueba de datos viejos o rotos. Las
 * tomas van en su propia clave (src/estado/tomas).
 */
import {
  CALIDADES,
  GENEROS,
  MODOS,
  TODAS_LAS_NOTAS,
  type Adorno,
  type Evento,
  type Llegada,
  type Riff,
  type Tema,
} from "@/core";

/** Si una canción guardada se puede usar. */
export const temaValido = (s: Tema | null | undefined) => {
  try {
    return (
      !!s &&
      Array.isArray(s.c) &&
      s.c.length > 0 &&
      !!GENEROS[s.g] &&
      !!MODOS[s.k.mo] &&
      s.c.every((c) => !!CALIDADES[c.split(":")[1] as keyof typeof CALIDADES])
    );
  } catch {
    return false;
  }
};

/** Las canciones propias que se entienden. */
export const leerCanciones = (x: unknown): Tema[] =>
  Array.isArray(x)
    ? (x as Tema[]).filter((s) => temaValido(s) && typeof s.n == "string")
    : [];

/** Los riffs guardados que se entienden. */
export const leerRiffs = (x: unknown): RiffGuardado[] =>
  Array.isArray(x)
    ? (x as RiffGuardado[]).filter(
        (r) =>
          !!r &&
          typeof r.n == "string" &&
          !!r.n &&
          !!r.r &&
          typeof r.r == "object",
      )
    : [];

/** Una nota de una frase guardada: dónde se toca (índice en el mástil) y cómo. */
export interface NotaDeFrase {
  b: number;
  d: number;
  /** Índice en TODAS_LAS_NOTAS. */
  i: number;
  /** Lo que suena (con bend, un tono arriba). */
  m: number;
  t: Llegada;
  x: Adorno;
  /** La zona de la que sale (índices). */
  p: number[];
  go?: number;
  /** Cuántas cuerdas más se tocan con ella; cuáles, depende del acorde. */
  jn?: 1 | 2;
  /** En un bend, qué hace la otra cuerda (ver Evento). */
  jd?: 1 | 2;
}

/** Una frase de Frases que se guardó como favorita. */
export interface FraseGuardada {
  id: string;
  n: string;
  creada: number;
  /** La canción sobre la que se escuchó (sus acordes y su tono). */
  cancion: Tema;
  bpm: number;
  notas: NotaDeFrase[];
}

/** Un riff guardado. `t` (cuándo) y `de` (sobre qué canción) existen desde esta versión. */
export interface RiffGuardado {
  n: string;
  r: Riff;
  t?: number;
  de?: string;
}

/** Cuántas frases favoritas se guardan como mucho. */
export const MAX_FRASES = 50;

/** Una frase de la página, lista para guardar. */
export const notasDeFrase = (base: readonly Evento[]): NotaDeFrase[] =>
  base.map((e) => ({
    b: e.b,
    d: e.d,
    i: e.n.i,
    m: e.m,
    t: e.t,
    x: e.x,
    p: e.P.map((n) => n.i),
    ...(e.go ? { go: e.go } : {}),
    ...(e.jn ? { jn: e.jn } : {}),
    ...(e.jd ? { jd: e.jd } : {}),
  }));

/** La frase guardada, otra vez como la arma la página. */
export const eventosDeFrase = (f: FraseGuardada): Evento[] =>
  f.notas.map((x) => ({
    b: x.b,
    d: x.d,
    n: TODAS_LAS_NOTAS[x.i],
    P: x.p.map((i) => TODAS_LAS_NOTAS[i]),
    m: x.m,
    t: x.t,
    x: x.x,
    ok: 1,
    ...(x.go ? { go: x.go } : {}),
    ...(x.jn ? { jn: x.jn } : {}),
    ...(x.jd ? { jd: x.jd } : {}),
  }));

/** Si dos frases tienen las mismas notas (para no guardar dos veces la misma). */
export const mismaFrase = (
  a: readonly NotaDeFrase[],
  b: readonly NotaDeFrase[],
) =>
  a.length == b.length &&
  a.every(
    (x, k) =>
      x.b == b[k].b &&
      x.d == b[k].d &&
      x.i == b[k].i &&
      x.t == b[k].t &&
      x.x == b[k].x &&
      x.jn == b[k].jn &&
      x.jd == b[k].jd,
  );

const esNumero = (x: unknown): x is number =>
  typeof x == "number" && Number.isFinite(x);
const esIndice = (x: unknown): x is number =>
  Number.isInteger(x) &&
  (x as number) >= 0 &&
  (x as number) < TODAS_LAS_NOTAS.length;

function leerNota(x: unknown): NotaDeFrase | null {
  if (!x || typeof x != "object") return null;
  const o = x as Record<string, unknown>;
  if (!esNumero(o.b) || !esNumero(o.d) || !esIndice(o.i) || !esNumero(o.m))
    return null;
  if (!["", "h", "p", "s"].includes(o.t as string)) return null;
  if (!["", "b", "v"].includes(o.x as string)) return null;
  if (!Array.isArray(o.p) || !o.p.every(esIndice)) return null;
  return {
    b: o.b,
    d: o.d,
    i: o.i,
    m: o.m,
    t: o.t as Llegada,
    x: o.x as Adorno,
    p: o.p as number[],
    ...(o.go ? { go: 1 } : {}),
    ...(o.jn === 1 || o.jn === 2 ? { jn: o.jn } : {}),
    ...(o.jd === 1 || o.jd === 2 ? { jd: o.jd } : {}),
  };
}

/** Una frase guardada, o null si no cumple el formato. */
export function leerFrase(x: unknown): FraseGuardada | null {
  if (!x || typeof x != "object") return null;
  const o = x as Record<string, unknown>;
  if (typeof o.id != "string" || !o.id) return null;
  if (typeof o.n != "string" || !o.n.trim()) return null;
  if (!esNumero(o.creada) || !esNumero(o.bpm)) return null;
  if (!temaValido(o.cancion as Tema)) return null;
  if (!Array.isArray(o.notas) || !o.notas.length) return null;
  const notas = o.notas.map(leerNota);
  if (notas.some((n) => !n)) return null;
  return {
    id: o.id,
    n: o.n.trim().slice(0, 60),
    creada: o.creada,
    cancion: o.cancion as Tema,
    bpm: o.bpm,
    notas: notas as NotaDeFrase[],
  };
}

/** Las frases guardadas que se entienden, sin ids repetidos. */
export function leerFrases(x: unknown): FraseGuardada[] {
  if (!Array.isArray(x)) return [];
  const ids = new Set<string>();
  const out: FraseGuardada[] = [];
  for (const y of x) {
    const f = leerFrase(y);
    if (f && !ids.has(f.id)) {
      ids.add(f.id);
      out.push(f);
    }
  }
  return out.slice(0, MAX_FRASES);
}

/** "Frase 3 · Vuelta a casa", con el primer número libre. */
export function nombreDeFrase(frs: readonly FraseGuardada[], cancion: string) {
  const usados = frs
    .map((f) => /^Frase (\d+)/.exec(f.n)?.[1])
    .map(Number)
    .filter((k) => k > 0);
  return `Frase ${Math.max(0, ...usados) + 1} · ${cancion}`;
}
