/*
 * La toma abierta (en Libre): cuál se ve, cuál suena y por dónde va. La
 * lista de tomas guardadas está en src/estado/tomas; la reproducción la lleva
 * la sesión (src/motor/sesion) y publica acá por dónde va.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

export interface EstadoToma {
  /** La toma que se ve (su id), o null. */
  abierta: string | null;
  /** La que suena (su id), o null. */
  suena: string | null;
  /** Si suena más lenta. */
  lenta: boolean;
  /** Por dónde va: semicorchea de la toma, con fracción (null antes de la primera). */
  donde: number | null;
  /** Al terminar, que vuelva a empezar. */
  repetir: boolean;
}

export const tiendaToma = createStore<EstadoToma>()(() => ({
  abierta: null,
  suena: null,
  lenta: false,
  donde: null,
  repetir: false,
}));

export const useToma = <T>(elegir: (s: EstadoToma) => T) =>
  useStore(tiendaToma, elegir);

/** Abre una toma (o cierra la abierta, con null). */
export const abrirToma = (id: string | null) =>
  tiendaToma.setState({ abierta: id });

export const alternarRepetir = () =>
  tiendaToma.setState((s) => ({ repetir: !s.repetir }));
