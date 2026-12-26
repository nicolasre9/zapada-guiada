import type { GeneroId } from "../datos/tipos";
import type { AcordeId, NotaMidi, Tono } from "../teoria/tipos";
import type { Rango } from "./mastil";

/** Un lugar del mástil: cuerda (1 = la más aguda), traste y nota que suena. */
export interface NotaMastil {
  /** Índice en TODAS_LAS_NOTAS. */
  i: number;
  s: number;
  f: number;
  m: NotaMidi;
}

/** Cómo se llega a una nota sin púa: ligado ascendente, descendente o slide. */
export type Llegada = "" | "h" | "p" | "s";
/** Qué se le hace a la nota: bend o vibrato. */
export type Adorno = "" | "b" | "v";

/**
 * Una nota de una frase. b y d en semicorcheas desde el primer compás de la
 * ventana (una frase ocupa dos compases: 0 a 31).
 */
export interface Evento {
  b: number;
  d: number;
  /** Notas de las que sale la frase (su zona). */
  P: NotaMastil[];
  /** Dónde se toca. */
  n: NotaMastil;
  /** Lo que suena (con bend, un tono arriba de n.m). */
  m: NotaMidi;
  t: Llegada;
  x: Adorno;
  /** 1 si ya se decidieron sus adornos. */
  ok?: number;
  /** 1 si se llega cambiando de zona por la misma cuerda. */
  go?: number;
  /** Cuántas cuerdas más se tocan con esta (dobles y triples cuerdas). */
  jn?: 1 | 2;
  /**
   * Si la nota es un bend, qué hace la otra cuerda: 1 se estira también, 2 queda
   * quieta más arriba; si falta, al unísono. Es lo que se intenta primero.
   */
  jd?: 1 | 2;
  /** Cuáles, sobre el acorde que suena: más graves que n, salvo en un bend. */
  j?: NotaJunta[];
}

/** Una nota que se toca junto con otra, en otra cuerda. */
export interface NotaJunta extends NotaMastil {
  /** Si también se estira, a qué altura llega. */
  b?: NotaMidi;
}

/** Dificultad: cantidad de notas, figuras, saltos y técnicas. */
export interface Dificultad {
  n: number;
  f: number;
  j: number;
  t: number;
}

/** Técnicas permitidas: hammer-on, pull-off, slide, bend, vibrato y dobles cuerdas. */
export interface Tecnicas {
  h: number;
  p: number;
  s: number;
  b: number;
  v: number;
  /** Dobles y triples cuerdas. */
  d?: number;
}

/** Lo que la generación necesita saber del estado de la app. Se lee en vivo. */
export interface EstadoGeneracion {
  song: { c: AcordeId[]; k: Tono; g: GeneroId };
  df: Dificultad;
  tec: Tecnicas;
  /** Cuántas notas se ven: 0 tres notas, 1 cinco, 2 pentatónica, 3 escala completa. */
  lvl: number;
  /** "todo" o el índice de una zona fija ("0" a "6"). */
  zona: string;
  /** Cuánto mástil se ve. */
  ran: Rango;
  /** Duración del solo: 0 corto, 1 largo. */
  len: number;
  mode: string;
  riff?: { sg?: number } | null;
}

/** Una vuelta del solo: pregunta y respuesta en una sección. */
export interface VueltaSolo {
  sec: number;
  j: number;
  call: Evento[];
  ans: Evento[];
  /** Zona clara que se muestra. */
  P: NotaMastil[];
  /** Compás de la canción donde empieza. */
  bo: number;
}
