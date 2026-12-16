/*
 * Oído en un AudioWorklet: el análisis de la entrada (niveles y altura con
 * YIN) corre en el hilo de audio, sin trabar la página. Cada 15 ms manda al
 * hilo principal lo que midió sobre la ventana más reciente.
 */
import { getContext } from "tone";

import { niveles, yin, type Altura, type Niveles } from "./oido";

/** Lo que manda el oído cada 15 ms. */
export type Medida = Niveles & Altura;

export const NOMBRE_OIDO = "zapada-oido";

/**
 * Código del módulo del worklet. Lleva adentro yin y niveles como texto, así
 * no hace falta un archivo aparte ni configurar el bundler.
 */
export function codigoDelOido(): string {
  return `const yin = ${yin.toString()};
const niveles = ${niveles.toString()};
const SALTO = Math.round(sampleRate * 0.015);
class Oido extends AudioWorkletProcessor {
  constructor() {
    super();
    this.b = new Float32Array(4096);
    this.k = 0;
    this.umbral = 0.004;
    this.afinador = false;
    this.D = new Float32Array(Math.ceil(sampleRate / 50) + 8);
    this.port.onmessage = (e) => {
      const d = e.data;
      if (d.umbral != null) this.umbral = d.umbral;
      if (d.afinador != null) this.afinador = d.afinador;
    };
  }
  process(entradas) {
    const x = entradas[0] && entradas[0][0];
    if (!x) return true;
    const b = this.b, n = x.length;
    b.copyWithin(0, n);
    b.set(x, b.length - n);
    if ((this.k += n) < SALTO) return true;
    this.k = 0;
    const A = b.subarray(2048);
    const nv = niveles(A);
    let y = { f: 0, c: 0 };
    if (this.afinador) {
      if (nv.rms > Math.min(this.umbral, 0.004)) y = yin(b, sampleRate, 58, 1200, this.D);
    } else if (nv.rms > this.umbral) y = yin(A, sampleRate, 72, 1500, this.D);
    this.port.postMessage({ rms: nv.rms, ahora: nv.ahora, agudos: nv.agudos, f: y.f, c: y.c });
    return true;
  }
}
registerProcessor(${JSON.stringify(NOMBRE_OIDO)}, Oido);
`;
}

export interface Oido {
  /** Umbral de volumen (lineal) y si se está afinando (ventana más larga y graves). */
  configurar(umbral: number, afinador: boolean): void;
  cerrar(): void;
}

const cargados = new WeakSet<object>();

/**
 * Empieza a escuchar `fuente` (por ejemplo la entrada del micrófono) en el
 * contexto de Tone. alMedir recibe cada medida.
 */
export async function abrirOido(
  fuente: AudioNode,
  alMedir: (m: Medida) => void,
): Promise<Oido> {
  const ctx = getContext();
  const raw = ctx.rawContext as unknown as AudioContext;
  if (!cargados.has(raw)) {
    const url = URL.createObjectURL(
      new Blob([codigoDelOido()], { type: "application/javascript" }),
    );
    try {
      await raw.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    cargados.add(raw);
  }
  const nodo = ctx.createAudioWorkletNode(NOMBRE_OIDO, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: "explicit",
  });
  // sin salida audible, pero conectado para que el navegador lo procese
  const mudo = raw.createGain();
  mudo.gain.value = 0;
  fuente.connect(nodo);
  nodo.connect(mudo).connect(raw.destination);
  nodo.port.onmessage = (e: MessageEvent<Medida>) => alMedir(e.data);
  return {
    configurar(umbral, afinador) {
      nodo.port.postMessage({ umbral, afinador });
    },
    cerrar() {
      nodo.port.onmessage = null;
      try {
        fuente.disconnect(nodo);
      } catch {
        // ya estaba desconectada
      }
      nodo.disconnect();
      mudo.disconnect();
    },
  };
}
