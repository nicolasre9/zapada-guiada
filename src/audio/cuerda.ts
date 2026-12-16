import { hz } from "./muestras";

/**
 * Cuerda pulsada sintetizada (Karplus-Strong): una ráfaga de ruido que da
 * vueltas por una línea de retardo y se va apagando. Es el sonido de respaldo
 * mientras cargan las muestras grabadas, o si no se pueden cargar.
 *
 * - T: segundos que tarda en apagarse 60 dB.
 * - brillo: 0 a 1; más alto, ataque más brillante.
 * - azar: números al azar entre 0 y 1.
 */
export function cuerdaSintetica(
  midi: number,
  T: number,
  brillo: number,
  frecuenciaDeMuestreo: number,
  azar: () => number = Math.random,
): Float32Array {
  const sr = frecuenciaDeMuestreo;
  const per = sr / hz(midi);
  const n = (sr * Math.min(T * 0.6, 9)) | 0;
  const y = new Float32Array(n);
  const x = per - 0.5;
  const D = Math.floor(x);
  const fr = x - D;
  const g = 10 ** ((-3 * per) / (sr * T));
  const P = Math.ceil(per);
  const pk = Math.round(per * 0.16);
  const e = new Float32Array(P);
  let l = 0;
  for (let i = 0; i < P; i++) {
    l += brillo * (azar() * 2 - 1 - l);
    e[i] = l;
  }
  for (let i = 0; i < n; i++) {
    // excitación con el "peine" de la púa a un sexto de la cuerda
    const v = i < P ? e[i] - (i >= pk ? e[i - pk] * 0.7 : 0) : 0;
    const a = i < D ? 0 : y[i - D];
    const b = i < D + 1 ? 0 : y[i - D - 1];
    const c = i < D + 2 ? 0 : y[i - D - 2];
    y[i] = v + g * 0.5 * ((1 - fr) * (a + b) + fr * (b + c));
  }
  normalizar(y, 0.8);
  return y;
}

/** Escala la señal para que su pico sea `pico`. Devuelve el factor usado. */
export function normalizar(y: Float32Array, pico: number): number {
  let mx = 0;
  for (let i = 0; i < y.length; i++) mx = Math.max(mx, Math.abs(y[i]));
  if (!mx) return 1;
  const k = pico / mx;
  for (let i = 0; i < y.length; i++) y[i] *= k;
  return k;
}
