/*
 * La entrada de la guitarra: pedir el micrófono o la placa, abrir el oído
 * (src/audio/oido-worklet) sobre esa entrada y cerrarla. Qué hacer con cada
 * medida lo decide quien la abre.
 */
import { abrirOido, type Medida, type Oido } from "./oido-worklet";

/** Si esta página puede pedir el micrófono (no dentro de un iframe). */
export function puedeUsarMicrofono(): boolean {
  let arriba = false;
  try {
    arriba = window.top === window;
  } catch {
    arriba = false;
  }
  return arriba && !!navigator.mediaDevices?.getUserMedia;
}

/** Por qué no se pudo abrir la entrada, en palabras. */
export const ERRORES_ENTRADA = {
  permiso:
    "El navegador no dio permiso para usar el micrófono. Habilitalo en el ícono al lado de la dirección y probá de nuevo.",
  ninguna: "No encontré ningún micrófono ni placa conectada.",
  ocupada:
    "No pude abrir la entrada de audio. Fijate si la está usando otro programa.",
  oido: "Este navegador no puede analizar el audio de la entrada. Probá con Chrome, Edge, Firefox o Safari actualizados.",
} as const;

export function errorDeEntrada(e: unknown): string {
  const nombre = (e as { name?: string } | null)?.name;
  return nombre == "NotAllowedError"
    ? ERRORES_ENTRADA.permiso
    : nombre == "NotFoundError"
      ? ERRORES_ENTRADA.ninguna
      : ERRORES_ENTRADA.ocupada;
}

/** Nivel en dB, suavizado: sube rápido y baja despacio (para el medidor). */
export const suavizarNivel = (antes: number, rms: number) => {
  const db = 20 * Math.log10(rms + 1e-6);
  return antes + (db - antes) * (db > antes ? 0.6 : 0.12);
};

export interface OpcionesEntrada {
  /** La entrada elegida ("" = la del sistema). */
  dispositivo: string;
  /** Cancelar el eco (para tocar con parlantes). */
  ecos: boolean;
  /** Umbral de ruido (lineal) y si se está afinando. */
  umbral: number;
  afinador: boolean;
}

export type Apertura =
  | { error: string }
  | {
      error: "";
      /** Si la entrada elegida ya no está y se abrió la del sistema. */
      volvioAlSistema: boolean;
      dispositivos: { id: string; nombre: string }[];
      /** La que quedó abierta. */
      actual: string;
    };

export class EntradaGuitarra {
  private flujo: MediaStream | null = null;
  private fuente: MediaStreamAudioSourceNode | null = null;
  private oido: Oido | null = null;

  /**
   * `alMedir` recibe cada medida del oído (cada ~15 ms); `alDesconectar`,
   * si la entrada desaparece (se desenchufó la placa, por ejemplo).
   */
  constructor(
    private alMedir: (m: Medida) => void,
    private alDesconectar: () => void,
  ) {}

  get abierta() {
    return !!this.flujo;
  }

  /** Pide la entrada y empieza a escucharla en el contexto `ctx`. */
  async abrir(ctx: AudioContext, o: OpcionesEntrada): Promise<Apertura> {
    const pedir = (id: string) =>
      navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: o.ecos,
          noiseSuppression: false,
          autoGainControl: false,
          ...(id ? { deviceId: { exact: id } } : {}),
        },
      });
    let volvioAlSistema = false;
    try {
      try {
        this.flujo = await pedir(o.dispositivo);
      } catch (e) {
        if (!o.dispositivo) throw e;
        volvioAlSistema = true;
        this.flujo = await pedir("");
      }
    } catch (e) {
      return { error: errorDeEntrada(e) };
    }
    const flujo = this.flujo;
    this.fuente = ctx.createMediaStreamSource(flujo);
    this.oido?.cerrar();
    try {
      this.oido = await abrirOido(this.fuente, (m) => {
        if (this.flujo) this.alMedir(m);
      });
      this.oido.configurar(o.umbral, o.afinador);
    } catch {
      flujo.getTracks().forEach((t) => t.stop());
      this.flujo = null;
      return { error: ERRORES_ENTRADA.oido };
    }
    const lista = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind == "audioinput",
    );
    const pista = flujo.getAudioTracks()[0];
    if (pista)
      pista.onended = () => {
        this.alDesconectar();
      };
    return {
      error: "",
      volvioAlSistema,
      dispositivos: lista.map((d, i) => ({
        id: d.deviceId,
        nombre: d.label || "Entrada " + (i + 1),
      })),
      actual: pista?.getSettings?.().deviceId || "",
    };
  }

  /** Cambiar el umbral de ruido o pasar a afinar. */
  configurar(umbral: number, afinador: boolean) {
    this.oido?.configurar(umbral, afinador);
  }

  cerrar() {
    this.oido?.cerrar();
    this.oido = null;
    this.flujo?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    this.fuente?.disconnect();
    this.fuente = null;
    this.flujo = null;
  }
}
