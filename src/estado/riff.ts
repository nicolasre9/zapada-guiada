/*
 * El editor de riffs. El riff y los guardados viven en el estado de la zapada
 * (src/estado/zapada: riff, rfs); acá la sesión publica lo que solo ella
 * sabe: la nota elegida en la tablatura, si la banda está tocando y si hay un
 * riff anterior al que volver.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import type { Riff } from "@/core";

export interface NotaElegida {
  /** "Mi, 3ª cuerda, traste 9". */
  texto: string;
  /** Si está silenciada. */
  muda: boolean;
}

export interface EstadoRiff {
  /** La nota elegida en la tablatura, o null. */
  nota: NotaElegida | null;
  /** La del mástil que se ofrece en su lugar ("Mi"), o null. */
  candidata: string | null;
  /** Con la banda tocando, los cambios suenan sobre la marcha. */
  corriendo: boolean;
  /** Hay un riff anterior al que volver. */
  hayAnterior: boolean;
  /** El nombre que se propone al guardar: "Riff 3". */
  sugerido: string;
}

export const tiendaRiff = createStore<EstadoRiff>()(() => ({
  nota: null,
  candidata: null,
  corriendo: false,
  hayAnterior: false,
  sugerido: "Riff 1",
}));

export const useRiff = <T>(elegir: (s: EstadoRiff) => T) =>
  useStore(tiendaRiff, elegir);

/** Los ajustes del riff que se eligen de una lista. */
export type AjusteRiff = "n" | "d" | "e" | "q" | "sg";

/** Si dos riffs son el mismo (para marcar el guardado que suena). */
export const mismoRiff = (a: Riff | null | undefined, b: Riff | null) =>
  !!a && !!b && JSON.stringify(a) == JSON.stringify(b);
