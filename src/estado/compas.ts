/*
 * Compás por compás. La canción vive en el estado de la zapada (song); acá la
 * app original publica lo que solo ella sabe: qué compás está elegido y, con
 * la banda tocando, qué compás y qué casillero suenan.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

export interface EstadoCompas {
  /** El compás elegido (índice en la canción). */
  sel: number;
  /** Lo que suena: compás de la canción y casillero (0 a 15), o null. */
  suena: { b: number; i: number } | null;
}

export const tiendaCompas = createStore<EstadoCompas>()(() => ({
  sel: 0,
  suena: null,
}));

export const useCompas = <T>(elegir: (s: EstadoCompas) => T) =>
  useStore(tiendaCompas, elegir);
