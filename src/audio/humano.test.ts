import { describe, expect, it } from "vitest";

import { fantasma, matiz, peso } from "./humano";

const fijo = (x: number) => () => x;

describe("batería humana", () => {
  it("los tiempos fuertes pesan más", () => {
    expect(peso(0)).toBeGreaterThan(peso(4));
    expect(peso(4)).toBeGreaterThan(peso(2));
    expect(peso(2)).toBeGreaterThan(peso(1));
  });

  it("sin soltura, toca como la máquina", () => {
    const m = matiz("bombo", 0, Math.random, 0);
    expect(m.dt).toBeCloseTo(0);
    expect(m.v).toBeCloseTo(1);
    expect(matiz("caja", 4, Math.random, 0).dt).toBeCloseTo(0);
  });

  it("los corrimientos son de pocos milisegundos", () => {
    for (const p of ["bombo", "caja", "hat"] as const)
      for (const a of [0, 0.5, 0.999]) {
        const m = matiz(p, 3, fijo(a));
        expect(Math.abs(m.dt)).toBeLessThan(0.012);
        expect(m.v).toBeGreaterThan(0.6);
        expect(m.v).toBeLessThan(1.1);
      }
  });

  it("el redoblante va apenas atrás del tiempo", () => {
    expect(matiz("caja", 4, fijo(0.5)).dt).toBeGreaterThan(0);
  });

  it("golpes fantasma solo en semicorcheas sueltas", () => {
    const caja = "....x.......x...";
    expect(fantasma(caja, 1, 1, fijo(0))).toBe(true);
    expect(fantasma(caja, 2, 1, fijo(0))).toBe(false); // corchea
    expect(fantasma(caja, 3, 1, fijo(0))).toBe(false); // pegado al redoblante
    expect(fantasma(caja, 9, 0, fijo(0))).toBe(false); // género sin fantasmas
    expect(fantasma(caja, 9, 1, fijo(0.9))).toBe(false); // esta vez no
  });
});
