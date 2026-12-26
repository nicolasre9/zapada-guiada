/*
 * De las notas de la app a las de una toma, y de una toma a lo que el motor
 * de sonido sabe tocar. La altura nunca se guarda: sale de cuerda y traste.
 */
import { AL_AIRE } from "../generacion/mastil";
import type { Adorno, Llegada } from "../generacion/tipos";
import {
  BEND_COMUN,
  SEMICORCHEAS_POR_COMPAS,
  type Autor,
  type NotaToma,
  type Toma,
} from "./tipos";

/** La altura (MIDI) de la cuerda s en el traste f. */
export const alturaDe = (s: number, f: number) => AL_AIRE[s - 1] + f;

/** Lo que suena: con un bend, la altura a la que llega. */
export const sonidoDe = (n: NotaToma) =>
  alturaDe(n.s, n.f) + (n.x == "b" ? (n.sube ?? BEND_COMUN) : 0);

/** Cuántas semicorcheas dura la toma entera. */
export const largoDe = (t: Pick<Toma, "compases">) =>
  t.compases * SEMICORCHEAS_POR_COMPAS;

/** El acorde (su id) del compás k de la toma. */
export const acordeDelCompas = (
  t: Pick<Toma, "cancion" | "desde">,
  k: number,
) => t.cancion.c[(t.desde + k) % t.cancion.c.length];

/** Orden de las notas: por comienzo y, a la vez, de la cuerda aguda a la grave. */
export const ordenarNotas = (l: readonly NotaToma[]) =>
  [...l].sort((a, b) => a.b - b.b || a.s - b.s);

/**
 * Una nota de la app (de una frase, de un riff o de la improvisación de la
 * página) tal como la trae el generador.
 */
export interface NotaDeLaApp {
  d: number;
  n: { s: number; f: number; m: number };
  /** Lo que suena (con un bend, más alto que n.m). */
  m: number;
  t: string;
  x: string;
  pm?: number | boolean;
  mu?: number | boolean;
  /** Las que suenan con ella, en otras cuerdas. */
  j?: readonly { s: number; f: number; m: number; b?: number }[];
}

const LLEGADAS: readonly Llegada[] = ["", "h", "p", "s"];
const ADORNOS: readonly Adorno[] = ["", "b", "v"];

/**
 * Pasa una nota de la app a la toma. `b` es dónde cae en la toma, ya en
 * semicorcheas enteras (redondear es cosa de quien graba).
 */
export function notaDeLaApp(e: NotaDeLaApp, b: number, de: Autor): NotaToma {
  const t = LLEGADAS.includes(e.t as Llegada) ? (e.t as Llegada) : "";
  const x = ADORNOS.includes(e.x as Adorno) ? (e.x as Adorno) : "";
  const n: NotaToma = {
    b,
    d: Math.max(1, Math.round(e.d)),
    s: e.n.s,
    f: e.n.f,
    t,
    x,
    de,
  };
  if (x == "b") {
    const sube = Math.round(e.m - e.n.m);
    if (sube >= 1 && sube <= 3 && sube != BEND_COMUN) n.sube = sube;
  }
  if (e.pm) n.pm = true;
  if (e.mu) n.mu = true;
  return n;
}

/** Una nota lista para el motor de sonido (la forma de `NotaQueSuena`). */
export interface NotaParaSonar {
  b: number;
  d: number;
  m: number;
  n: { s: number; f: number; m: number };
  t: Llegada;
  x: Adorno;
  mu?: boolean;
  pm?: boolean;
  /** Que la técnica se puede tocar. */
  ok: 1;
}

/** Las notas de la toma, listas para tocar. */
export function paraSonar(t: Pick<Toma, "notas">): NotaParaSonar[] {
  return t.notas.map((e) => {
    const r: NotaParaSonar = {
      b: e.b,
      d: e.d,
      m: sonidoDe(e),
      n: { s: e.s, f: e.f, m: alturaDe(e.s, e.f) },
      t: e.t,
      x: e.x,
      ok: 1,
    };
    if (e.mu) r.mu = true;
    if (e.pm) r.pm = true;
    return r;
  });
}
