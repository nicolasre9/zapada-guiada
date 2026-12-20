/*
 * Lo que muestra el mástil de la app: qué notas se ven y cómo, qué se tocó
 * y qué conviene tocar después. Lo calcula la sesión (src/motor/sesion) con
 * la teoría y el acorde que suena, y lo dibuja el componente Mastil.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import type { NotaDelMastil } from "@/components/mastil/tipos";
import type { Toque } from "@/components/mastil/enlaces";

export interface EscenaMastil {
  notas: NotaDelMastil[];
  primerTraste: number;
  ultimoTraste: number;
  sugeridas: number[];
  /** Zona clara fija (en el solo); si no hay, sigue a la última nota. */
  zona: { desde: number; hasta: number } | null;
  /** Solo el mar, sin mástil (al editar la canción o el riff). */
  soloAgua: boolean;
  /** Un tipo de nota resaltado (desde la leyenda): las demás se apagan. */
  resalta: "r" | "c" | "t" | null;
  /** Últimos toques, del más viejo al más nuevo. */
  toques: Toque[];
  /** Qué hacer cuando se toca una nota en pantalla (índice de la nota). */
  alTocar: (i: number) => void;
}

const MAX_TOQUES = 14;

export const tiendaMastil = createStore<EscenaMastil>()(() => ({
  notas: [],
  primerTraste: 0,
  ultimoTraste: 17,
  sugeridas: [],
  zona: null,
  soloAgua: false,
  resalta: null,
  toques: [],
  alTocar: () => {},
}));

/** Reloj de la página, en segundos (el mismo que usa el dibujo). */
export const ahora = () => performance.now() / 1000;

/** Suma un toque (lo tocó quien toca, la página o el micrófono). */
export function registrarToque(i: number, tipo: Toque["tipo"]) {
  tiendaMastil.setState((s) => ({
    toques: [...s.toques, { i, t: ahora(), tipo }].slice(-MAX_TOQUES),
  }));
}

export const useEscenaMastil = <T>(elegir: (s: EscenaMastil) => T) =>
  useStore(tiendaMastil, elegir);
