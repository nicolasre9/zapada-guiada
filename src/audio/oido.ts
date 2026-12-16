/*
 * Detección de altura para escuchar la guitarra.
 *
 * Estas funciones también corren dentro del AudioWorklet (ver
 * oido-worklet.ts), que las recibe como texto: por eso cada una tiene que
 * ser autocontenida, sin usar nada de fuera de su propio cuerpo.
 */

/** Altura detectada: f en Hz (0 si no hay) y c, la confianza de 0 a 1. */
export interface Altura {
  f: number;
  c: number;
}

/**
 * YIN: busca el período en que la onda se repite. Analiza la primera mitad de
 * x comparándola con la segunda. lo y hi acotan las frecuencias buscadas.
 * `D` es un espacio de trabajo opcional para no pedir memoria en cada llamada.
 */
export function yin(
  x: Float32Array,
  sr: number,
  lo = 72,
  hi = 1500,
  D?: Float32Array,
): Altura {
  const W = x.length >> 1;
  const a = Math.max(2, (sr / hi) | 0);
  const b = Math.min(W - 2, Math.ceil(sr / lo));
  const d = D && D.length > b + 1 ? D : new Float32Array(b + 4);
  let sum = 0;
  let best = -1;
  d[0] = 1;
  for (let t = 1; t <= b + 1; t++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const v = x[i] - x[i + t];
      s += v * v;
    }
    sum += s;
    d[t] = sum ? (s * t) / sum : 1;
  }
  for (let t = a; t <= b; t++)
    if (d[t] < 0.14) {
      while (t < b && d[t + 1] < d[t]) t++;
      best = t;
      break;
    }
  if (best < 0) {
    let m = 1;
    for (let t = a; t <= b; t++)
      if (d[t] < m) {
        m = d[t];
        best = t;
      }
    if (m > 0.32) return { f: 0, c: 1 - m };
  }
  const p = d[best - 1];
  const q = d[best];
  const r = d[best + 1];
  const k = p - 2 * q + r;
  return { f: sr / (best + (k ? (p - r) / (2 * k) : 0)), c: 1 - q };
}

/** Niveles de la ventana más reciente de la entrada. */
export interface Niveles {
  /** Volumen (RMS) de los últimos 1024 valores. */
  rms: number;
  /** Volumen de los últimos 512: sube de golpe en cada ataque. */
  ahora: number;
  /** Energía de agudos (diferencias) de los últimos 512: marca la púa. */
  agudos: number;
}

/** Niveles de una ventana de 2048 valores (la más nueva al final). */
export function niveles(x: Float32Array): Niveles {
  const n = x.length;
  let a = 0;
  let q = 0;
  let h = 0;
  for (let k = n - 1024; k < n; k++) {
    a += x[k] * x[k];
    if (k >= n - 512) {
      q += x[k] * x[k];
      h += (x[k] - x[k - 1]) ** 2;
    }
  }
  return {
    rms: Math.sqrt(a / 1024),
    ahora: Math.sqrt(q / 512),
    agudos: Math.sqrt(h / 512),
  };
}

/** Nota MIDI (con decimales) de una frecuencia. */
export const midiDeHz = (f: number) => 69 + 12 * Math.log2(f / 440);
