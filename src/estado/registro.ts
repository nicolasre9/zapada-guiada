/*
 * Lo que se va tocando y todavía no se guardó. En Libre la página anota
 * siempre, sin que haya que pedirlo: lo que tocás en el mástil y lo que
 * improvisa ella. Mientras suena la banda se publica lo último (`vivo`, para
 * la tablatura flotante); al parar queda entero en `toma`, para escucharlo y
 * decidir si se guarda. Los que no se guardaron quedan un rato en
 * `anteriores`. Nada de esto va al navegador: al cerrar la página se pierde.
 * Lo publica la sesión (src/motor/sesion).
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import type { NotaToma, Toma } from "@/core";

/** Lo último que se tocó, mientras suena la banda. */
export interface EnVivo {
  /** El primer compás que se publica (desde que empezó el registro). */
  base: number;
  /** Las notas desde ese compás; su comienzo cuenta desde el principio del registro. */
  notas: NotaToma[];
  /** El acorde de cada compás, desde que empezó el registro. */
  acordes: string[];
  /** La semicorchea que suena, desde que empezó el registro (-1 en la cuenta). */
  paso: number;
  /** Cuántas notas van en total. */
  cuantas: number;
  /** Si se puede guardar como toma (en Libre; en Solo es solo para ver). */
  guardable: boolean;
}

export interface EstadoRegistro {
  vivo: EnVivo | null;
  /** Por dónde va, con fracción: cambia en cada cuadro de la pantalla. */
  ahora: number;
  /** Lo último que se tocó, con la banda parada, sin guardar. */
  toma: Toma | null;
  /** Lo de antes, sin guardar: de lo más nuevo a lo más viejo. */
  anteriores: Toma[];
}

/** Cuántos registros sin guardar se recuerdan, además del último. */
export const MAX_ANTERIORES = 5;
/** Con menos notas que estas no vale la pena recordarlo. */
export const MIN_NOTAS = 3;

export const tiendaRegistro = createStore<EstadoRegistro>()(() => ({
  vivo: null,
  ahora: 0,
  toma: null,
  anteriores: [],
}));

export const useRegistro = <T>(elegir: (s: EstadoRegistro) => T) =>
  useStore(tiendaRegistro, elegir);

/** Deja una toma como la última; la que estaba pasa a las anteriores. */
export function dejarRegistro(toma: Toma) {
  tiendaRegistro.setState((s) => ({
    toma,
    anteriores:
      s.toma && s.toma.notas.length >= MIN_NOTAS
        ? [s.toma, ...s.anteriores].slice(0, MAX_ANTERIORES)
        : s.anteriores,
  }));
}

/** La toma sin guardar con ese id, o undefined. */
export const registrada = (id: string): Toma | undefined => {
  const s = tiendaRegistro.getState();
  return [s.toma, ...s.anteriores].find((t) => t?.id == id) ?? undefined;
};

/** Saca una toma sin guardar (porque se guardó o se descartó). */
export function olvidarRegistro(id: string) {
  tiendaRegistro.setState((s) => ({
    toma: s.toma?.id == id ? null : s.toma,
    anteriores: s.anteriores.filter((t) => t.id != id),
  }));
}

/** Si hay algo para guardar ahora. */
export const hayParaGuardar = (s: EstadoRegistro) =>
  s.vivo ? s.vivo.guardable && s.vivo.cuantas > 0 : !!s.toma;
