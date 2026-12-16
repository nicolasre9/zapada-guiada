import { describe, expect, it } from "vitest";

import { crearAzar } from "@/core";

import { cuerdaSintetica } from "./cuerda";
import { MUESTRAS, hz, midiDeNombre, muestraPara } from "./muestras";
import { conSwing, semicorchea } from "./tiempo";

describe("muestras", () => {
  it("lee los nombres de archivo como notas MIDI", () => {
    expect(midiDeNombre("A4")).toBe(69);
    expect(midiDeNombre("E2")).toBe(40);
    expect(midiDeNombre("Cs4")).toBe(61);
    expect(midiDeNombre("As1")).toBe(34);
    expect(() => midiDeNombre("H2")).toThrow();
  });

  it("cada instrumento cubre su registro con saltos de a lo sumo 5 semitonos", () => {
    for (const notas of Object.values(MUESTRAS)) {
      const m = notas.map(midiDeNombre);
      expect(m).toEqual([...m].sort((a, b) => a - b));
      for (let i = 1; i < m.length; i++)
        expect(m[i] - m[i - 1]).toBeLessThanOrEqual(5);
    }
    const bajo = MUESTRAS.bajo.map(midiDeNombre);
    // el bajo de la banda va de MIDI 28 a 38 más hasta una octava
    expect(bajo[0]).toBeLessThanOrEqual(28);
    expect(bajo[bajo.length - 1]).toBeGreaterThanOrEqual(48);
  });

  it("elige la muestra más cercana y la acelera o frena", () => {
    const d = [40, 43, 47];
    expect(muestraPara(40, d)).toEqual({ midi: 40, velocidad: 1 });
    expect(muestraPara(42, d).midi).toBe(43);
    expect(muestraPara(42, d).velocidad).toBeCloseTo(2 ** (-1 / 12));
    // empate: prefiere la más grave
    expect(muestraPara(45, d).midi).toBe(43);
    expect(muestraPara(30, d).velocidad).toBeCloseTo(2 ** (-10 / 12));
    expect(() => muestraPara(40, [])).toThrow();
  });

  it("convierte MIDI a Hz", () => {
    expect(hz(69)).toBe(440);
    expect(hz(57)).toBeCloseTo(220);
  });
});

describe("tiempo", () => {
  it("semicorchea según el tempo", () => {
    expect(semicorchea(60)).toBe(0.25);
  });

  it("con swing la segunda corchea de cada tiempo llega en el último tercio", () => {
    const esperado = [0, 4 / 3, 8 / 3, 10 / 3, 4, 4 + 8 / 3];
    [0, 1, 2, 3, 4, 6].forEach((b, i) =>
      expect(conSwing(b)).toBeCloseTo(esperado[i]),
    );
    // posiciones entre semicorcheas (tresillos) no se mueven
    expect(conSwing(4 / 3)).toBe(4 / 3);
  });
});

describe("cuerda sintetizada", () => {
  const sr = 48000;
  it("dura según el tiempo de apagado y tiene pico 0.8", () => {
    const y = cuerdaSintetica(64, 2, 0.5, sr, crearAzar(1).siguiente);
    expect(y.length).toBe((sr * 1.2) | 0);
    expect(Math.max(...y.map(Math.abs))).toBeCloseTo(0.8);
  });

  it("es reproducible con la misma semilla", () => {
    const a = cuerdaSintetica(52, 1, 0.6, sr, crearAzar(7).siguiente);
    const b = cuerdaSintetica(52, 1, 0.6, sr, crearAzar(7).siguiente);
    expect(a).toEqual(b);
  });

  it("se apaga: el final es mucho más bajo que el principio", () => {
    const y = cuerdaSintetica(57, 1, 0.6, sr, crearAzar(3).siguiente);
    const rms = (a: Float32Array) =>
      Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
    const n = y.length;
    expect(rms(y.slice(n - 2000))).toBeLessThan(rms(y.slice(0, 2000)) / 10);
  });
});
