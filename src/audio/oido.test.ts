import { execSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { crearAzar } from "@/core";

import { cuerdaSintetica } from "./cuerda";
import { hz } from "./muestras";
import { midiDeHz, niveles, yin } from "./oido";

const sr = 48000;
const onda = (n: number, f: (i: number) => number) =>
  Float32Array.from({ length: n }, (_, i) => f(i));

// el YIN de la app original (commit 21540dd), para comparar
const yinOriginal = (() => {
  const app = execSync("git show 21540dd:src/legacy/app.js", {
    encoding: "utf8",
  });
  const fn = app.split("\n").filter((l, i, L) => {
    const a = L.findIndex((x) => x.startsWith("function yin("));
    return i >= a && i < a + 5;
  });
  return new Function(fn.join("\n") + "\nreturn yin;")() as (
    x: Float32Array,
    sr: number,
    lo?: number,
    hi?: number,
  ) => { f: number; c: number };
})();

describe("yin", () => {
  it("encuentra la frecuencia de una onda pura", () => {
    for (const f of [82.41, 110, 196, 440, 987.8]) {
      const y = yin(
        onda(2048, (i) => Math.sin((2 * Math.PI * f * i) / sr)),
        sr,
      );
      expect(Math.abs(midiDeHz(y.f) - midiDeHz(f))).toBeLessThan(0.05);
      expect(y.c).toBeGreaterThan(0.95);
    }
  });

  it("encuentra la nota de una cuerda sintetizada", () => {
    for (const m of [45, 52, 57, 64, 69, 76]) {
      const x = cuerdaSintetica(m, 2, 0.5, sr, crearAzar(m).siguiente);
      const y = yin(x.subarray(4800, 4800 + 2048), sr);
      expect(Math.round(midiDeHz(y.f))).toBe(m);
    }
  });

  it("no inventa altura en el ruido", () => {
    const r = crearAzar(5).siguiente;
    const y = yin(
      onda(2048, () => r() * 2 - 1),
      sr,
    );
    expect(y.f).toBe(0);
  });

  it("da lo mismo que el de la app original", () => {
    const r = crearAzar(11).siguiente;
    const casos = [
      onda(2048, (i) => Math.sin((2 * Math.PI * 146.8 * i) / sr)),
      onda(4096, (i) => Math.sin((2 * Math.PI * 61.7 * i) / sr) + 0.3 * r()),
      cuerdaSintetica(60, 2, 0.6, sr, r).subarray(2000, 4048),
      onda(2048, () => r() * 2 - 1),
    ];
    for (const x of casos) {
      expect(yin(x, sr)).toEqual(yinOriginal(x, sr));
      expect(yin(x, sr, 58, 1200, new Float32Array(2000))).toEqual(
        yinOriginal(x, sr, 58, 1200),
      );
    }
  });
});

describe("niveles", () => {
  it("mide volumen, ataque y agudos al final de la ventana", () => {
    const x = new Float32Array(2048);
    expect(niveles(x)).toEqual({ rms: 0, ahora: 0, agudos: 0 });
    x.fill(0.5, 1536);
    const n = niveles(x);
    expect(n.ahora).toBeCloseTo(0.5);
    expect(n.rms).toBeCloseTo(Math.sqrt(0.125));
    expect(n.agudos).toBeCloseTo(Math.sqrt(0.25 / 512));
    expect(midiDeHz(hz(57))).toBeCloseTo(57);
  });
});
