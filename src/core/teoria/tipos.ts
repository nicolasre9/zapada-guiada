/** Clase de altura: 0 = Do, 1 = Do#, ..., 11 = Si. */
export type ClaseDeAltura = number;

/** Nota MIDI (60 = Do central). */
export type NotaMidi = number;

export type ModoId =
  "menor" | "mayor" | "dorico" | "mixo" | "frigio" | "armonica" | "blues";

export interface Modo {
  /** Nombre para mostrar. */
  n: string;
  /** Escala completa, en semitonos desde la tónica. */
  f: number[];
  /** Pentatónica. */
  p: number[];
  /** Las tres notas base. */
  t: number[];
  /** 1 si es menor, 0 si es mayor. */
  m: 0 | 1;
  /** Distancia a su mayor relativa (decide bemoles o sostenidos). */
  j: number;
}

export type CalidadId =
  | "M"
  | "m"
  | "7"
  | "m7"
  | "j"
  | "s2"
  | "s4"
  | "a9"
  | "ma9"
  | "9"
  | "m9"
  | "j9"
  | "jl"
  | "6"
  | "m6"
  | "5"
  | "d"
  | "h"
  | "au";

export interface Calidad {
  /** Sufijo de cifrado (m, 7, maj7, ...). */
  s: string;
  /** Notas de reposo, en semitonos desde la fundamental. */
  t: number[];
  /** Notas agregadas (color). */
  e: number[];
}

/**
 * Id de acorde: "fundamental:calidad", por ejemplo "9:m" es La menor.
 * Es el formato que se guarda en localStorage.
 */
export type AcordeId = string;

export interface Acorde {
  id: AcordeId;
  /** Fundamental (clase de altura). */
  r: ClaseDeAltura;
  q: CalidadId;
  /** Notas de reposo, en semitonos desde la fundamental. */
  t: number[];
  /** Quinta del acorde: 7 justa, 6 disminuida u 8 aumentada. */
  fi: number;
  /** Tercera (o la nota que hace de tercera): 4, 3, 2, 5 o 0 si no hay. */
  te: number;
  /** Voces para el pad, en MIDI (hasta cinco). */
  p: NotaMidi[];
  /** Nota del bajo, en MIDI. */
  b: NotaMidi;
}

export interface Tono {
  /** Tónica. */
  r: ClaseDeAltura;
  mo: ModoId;
}

/** Qué función cumple una nota sobre un acorde: reposo, color o tensión. */
export type TipoDeNota = "r" | "c" | "t";

/** Cómo se nombran las notas: Do Re Mi (solfeo) o C D E (cifrado americano). */
export type Sistema = "do" | "c";

export interface Notacion {
  /** Nombres de las notas, con bemoles o sostenidos según el tono. */
  notas: readonly string[];
  /** La raíz de los acordes: en el mismo sistema que las notas. */
  cifrado: readonly string[];
}

export interface Lectura {
  /** Acordes leídos, uno por compás (como máximo 32). */
  c: AcordeId[];
  /** Palabras que no se entendieron. */
  mal: string[];
  /** true si había más de 32 compases y se recortó. */
  mas: boolean;
}
