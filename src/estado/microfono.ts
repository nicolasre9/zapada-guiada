/*
 * Cómo está la entrada de la guitarra. Lo publica la app original, que abre
 * el micrófono y analiza el audio; lo muestra el panel de Ajustes.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

export interface EstadoMicrofono {
  /** Si este navegador y esta página pueden usar el micrófono. */
  puede: boolean;
  escuchando: boolean;
  /** Qué está pasando (permiso, errores, consejos). */
  mensaje: string;
  /** Nivel de la entrada, en dB. */
  nivel: number;
  dispositivos: { id: string; nombre: string }[];
  /** La entrada que está abierta. */
  actual: string;
}

export const tiendaMicrofono = createStore<EstadoMicrofono>()(() => ({
  puede: false,
  escuchando: false,
  mensaje: "",
  nivel: -99,
  dispositivos: [],
  actual: "",
}));

export const useMicrofono = <T>(elegir: (s: EstadoMicrofono) => T) =>
  useStore(tiendaMicrofono, elegir);

/** Posición (en %) de un nivel en dB sobre el medidor, de -72 a -6 dB. */
export const enMedidor = (db: number) =>
  Math.min(100, Math.max(0, ((db + 72) / 66) * 100));
