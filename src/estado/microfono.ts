/*
 * Cómo está la entrada de la guitarra. Lo publica la sesión, que abre
 * el micrófono y analiza el audio; lo muestran la barra y el panel de Ajustes.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

/** En qué anda la entrada: lo que muestra el botón de la barra. */
export type FaseMicrofono = "apagado" | "pidiendo" | "escuchando" | "error";

export interface EstadoMicrofono {
  /** Si este navegador y esta página pueden usar el micrófono. */
  puede: boolean;
  escuchando: boolean;
  fase: FaseMicrofono;
  /** Escuchando, pero hace rato que no llega nada más fuerte que el umbral. */
  baja: boolean;
  /** El nombre de la última nota que se oyó. */
  ultima: string;
  /** Cuántas notas se oyeron desde que se abrió la página (para Probar). */
  oidas: number;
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
  fase: "apagado",
  baja: false,
  ultima: "",
  oidas: 0,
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

/** Lo que dice la barra sobre la entrada, o null si está apagada. */
export function textoDeLaEntrada(
  m: Pick<EstadoMicrofono, "fase" | "baja" | "ultima">,
): string | null {
  if (m.fase == "pidiendo") return "Pidiendo permiso…";
  if (m.fase == "error") return "No te puedo escuchar";
  if (m.fase != "escuchando") return null;
  if (m.baja) return "Señal muy baja";
  return m.ultima ? `Te escucho: ${m.ultima}` : "Escuchando";
}

/** La sensibilidad en palabras: el umbral de ruido (dB) de cada opción. */
export const SENSIBILIDADES = [
  [-60, "Capta todo"],
  [-48, "Normal"],
  [-36, "Solo lo fuerte"],
] as const;

/** La opción más cercana a un umbral cualquiera (guardado con el deslizador de antes). */
export const sensibilidadDe = (gate: number) =>
  SENSIBILIDADES.reduce((a, b) =>
    Math.abs(b[0] - gate) < Math.abs(a[0] - gate) ? b : a,
  )[0];
