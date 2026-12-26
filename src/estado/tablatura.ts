/*
 * La tablatura de la frase (o del riff) que suena. La sesión decide
 * qué frase mostrar y la publica acá; el componente de React la dibuja.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

/** Una nota de la tablatura, en semicorcheas (32 por frase de dos compases). */
export interface NotaTab {
  /** Comienzo y duración, en semicorcheas. */
  b: number;
  d: number;
  /** Cuerda (1 a 6) y traste. */
  s: number;
  f: number;
  /** Cómo se llega desde la anterior: hammer-on, pull-off, slide. */
  t: string;
  /** Adorno: bend o vibrato. */
  x: string;
  /** En los riffs: id para elegirla, silenciada, palm mute, power chord. */
  id?: number;
  mu?: boolean;
  pm?: boolean;
  pc?: boolean;
  /** Traste de la quinta en el power chord. */
  q5?: number;
  /** Las que se tocan junto con ella, en otras cuerdas (b: también con bend). */
  j?: { s: number; f: number; b?: boolean }[];
}

export interface EstadoTablatura {
  visible: boolean;
  titulo: string;
  /** "12 notas", o vacío. */
  cantidad: string;
  /** Con la banda parada se puede escuchar sola o lenta. */
  parado: boolean;
  notas: NotaTab[];
  /** De oído: la tablatura tapada. */
  oido: boolean;
  /** Es un riff: las notas se eligen para editarlas. */
  riff: boolean;
  /** Se muestra la pregunta mientras se contesta. */
  atenuada: boolean;
  /** La nota del riff elegida (id), o null. */
  seleccionada: number | null;
  /** La nota que suena (índice), o -1. */
  activa: number;
  /** La técnica de la nota que suena: "hammer-on + vibrato". */
  tecnica: string;
  /** Su letra (h, p, s, b o v), para abrir la explicación en la Ayuda. */
  tecnicaClave: string;
}

/** "Escuchar lenta": la frase y las tomas suenan a esta fracción del tempo. */
export const VELOCIDAD_LENTA = 0.6;
export const ESCUCHAR_LENTA = `Escuchar al ${Math.round(VELOCIDAD_LENTA * 100)} %`;

export const tiendaTablatura = createStore<EstadoTablatura>()(() => ({
  visible: false,
  titulo: "",
  cantidad: "",
  parado: true,
  notas: [],
  oido: false,
  riff: false,
  atenuada: false,
  seleccionada: null,
  activa: -1,
  tecnica: "",
  tecnicaClave: "",
}));

export const useTablatura = <T>(elegir: (s: EstadoTablatura) => T) =>
  useStore(tiendaTablatura, elegir);
