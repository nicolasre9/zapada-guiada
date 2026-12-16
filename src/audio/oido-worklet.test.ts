import { describe, expect, it } from "vitest";

import { midiDeHz } from "./oido";
import { NOMBRE_OIDO, codigoDelOido, type Medida } from "./oido-worklet";

/** Corre el módulo del worklet en un entorno simulado. */
function cargarWorklet(sampleRate: number) {
  const registrados = new Map<string, new () => unknown>();
  class AudioWorkletProcessor {
    port = {
      enviados: [] as Medida[],
      onmessage: null as null | ((e: { data: unknown }) => void),
      postMessage(m: Medida) {
        this.enviados.push(m);
      },
    };
  }
  new Function(
    "sampleRate",
    "AudioWorkletProcessor",
    "registerProcessor",
    codigoDelOido(),
  )(sampleRate, AudioWorkletProcessor, (n: string, c: new () => unknown) =>
    registrados.set(n, c),
  );
  const P = registrados.get(NOMBRE_OIDO)!;
  return new P() as AudioWorkletProcessor & {
    process(e: Float32Array[][]): boolean;
  };
}

const sr = 48000;
function tocar(
  p: ReturnType<typeof cargarWorklet>,
  f: number,
  segundos: number,
  amp = 0.3,
) {
  for (let q = 0; q < (sr * segundos) / 128; q++) {
    const x = Float32Array.from(
      { length: 128 },
      (_, i) => amp * Math.sin((2 * Math.PI * f * (q * 128 + i)) / sr),
    );
    expect(p.process([[x]])).toBe(true);
  }
}

describe("worklet del oído", () => {
  it("mide cada 15 ms y encuentra la nota", () => {
    const p = cargarWorklet(sr);
    tocar(p, 196, 0.5);
    const m = p.port.enviados;
    expect(m.length).toBeGreaterThan(28);
    expect(m.length).toBeLessThan(36);
    const z = m[m.length - 1];
    expect(z.rms).toBeCloseTo(0.3 / Math.SQRT2, 2);
    expect(Math.abs(midiDeHz(z.f) - midiDeHz(196))).toBeLessThan(0.05);
  });

  it("debajo del umbral no busca altura", () => {
    const p = cargarWorklet(sr);
    p.port.onmessage!({ data: { umbral: 0.5 } });
    tocar(p, 196, 0.2);
    expect(p.port.enviados.every((z) => z.f == 0)).toBe(true);
  });

  it("en modo afinador llega a los graves (Re de drop D)", () => {
    const p = cargarWorklet(sr);
    p.port.onmessage!({ data: { afinador: true } });
    tocar(p, 73.42, 0.3);
    const z = p.port.enviados.at(-1)!;
    expect(Math.round(midiDeHz(z.f))).toBe(38);
  });

  it("sin entrada no hace nada", () => {
    const p = cargarWorklet(sr);
    expect(p.process([[]])).toBe(true);
    expect(p.port.enviados).toEqual([]);
  });
});
