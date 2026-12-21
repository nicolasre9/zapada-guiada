/*
 * Una toma: lo que se grabó tocando en Libre (en el mástil de la pantalla,
 * en tu guitarra o lo que improvisó la página), para verlo como tablatura, volver a
 * escucharlo y editarlo nota por nota.
 */
import type { Tema } from "../datos/temas";
import type { Adorno, Llegada } from "../generacion/tipos";

/** Quién tocó la nota. */
export type Autor = "yo" | "pagina";

/** Qué acompaña la toma: la banda o solo el clic del metrónomo. */
export type Acompanamiento = "banda" | "clic";

/** Una nota de la toma. */
export interface NotaToma {
  /** Comienzo, en semicorcheas desde el principio de la toma. */
  b: number;
  /** Duración, en semicorcheas (al menos 1). */
  d: number;
  /** Cuerda, de 1 (aguda) a 6 (grave). */
  s: number;
  /** Traste, 0 al aire. */
  f: number;
  /** Cómo se llega desde la nota anterior: hammer-on, pull-off o slide. */
  t: Llegada;
  /** Bend o vibrato. */
  x: Adorno;
  /** En un bend, cuántos semitonos sube (1 a 3; si falta, 2). */
  sube?: number;
  /** Palm mute. */
  pm?: boolean;
  /** Silenciada (muteada con la mano izquierda). */
  mu?: boolean;
  de: Autor;
}

/** Una toma guardada. */
export interface Toma {
  id: string;
  /** Nombre. */
  n: string;
  /** Cuándo se creó (milisegundos desde 1970). */
  creada: number;
  bpm: number;
  acomp: Acompanamiento;
  /** Copia de la canción al grabar: acordes, género y tono. */
  cancion: Tema;
  /** En qué compás de la canción empieza (los acordes siguen desde ahí). */
  desde: number;
  /** Cuántos compases dura. */
  compases: number;
  /** Ordenadas por comienzo y, a la vez, de la cuerda aguda a la grave. */
  notas: NotaToma[];
}

/** Semicorcheas en un compás de 4/4. */
export const SEMICORCHEAS_POR_COMPAS = 16;

/** El traste más alto que se puede escribir. */
export const MAX_TRASTE = 22;

/** Cuántos compases puede durar una toma como mucho (unos 10 minutos a 100 bpm). */
export const MAX_COMPASES = 256;

/** Cuántos semitonos sube un bend si no se dice. */
export const BEND_COMUN = 2;
