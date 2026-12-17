/*
 * El mapa del modo Solo: qué parte suena o está elegida, si se practica una
 * sola parte y por dónde va la banda. Lo publica la app original.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

export interface EstadoSolo {
  /** La parte que suena (o la elegida, con la banda parada). */
  seccion: number;
  /** La parte elegida para practicar. */
  elegida: number;
  /** Se repite solo la parte elegida. */
  practicando: boolean;
  /** Por dónde va la banda, en vueltas de cuatro compases, o -1 parada. */
  progreso: number;
}

export const tiendaSolo = createStore<EstadoSolo>()(() => ({
  seccion: 0,
  elegida: 0,
  practicando: false,
  progreso: -1,
}));

export const useSolo = <T>(elegir: (s: EstadoSolo) => T) =>
  useStore(tiendaSolo, elegir);
