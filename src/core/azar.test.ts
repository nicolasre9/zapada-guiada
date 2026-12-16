import { describe, expect, it } from "vitest";

import { crearAzar } from "./azar";

describe("azar con semilla", () => {
  it("la misma semilla da la misma secuencia", () => {
    const a = crearAzar(42);
    const b = crearAzar(42);
    const sa = Array.from({ length: 20 }, () => a.siguiente());
    expect(Array.from({ length: 20 }, () => b.siguiente())).toEqual(sa);
  });

  it("semillas distintas dan secuencias distintas", () => {
    expect(crearAzar(1).siguiente()).not.toBe(crearAzar(2).siguiente());
  });

  it("da números en [0, 1) bien repartidos", () => {
    const z = crearAzar(7);
    const n = Array.from({ length: 10000 }, () => z.siguiente());
    expect(Math.min(...n)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...n)).toBeLessThan(1);
    const media = n.reduce((s, x) => s + x, 0) / n.length;
    expect(media).toBeGreaterThan(0.48);
    expect(media).toBeLessThan(0.52);
  });

  it("elegir devuelve elementos de la lista", () => {
    const z = crearAzar(3);
    const l = ["a", "b", "c"];
    for (let i = 0; i < 100; i++) expect(l).toContain(z.elegir(l));
  });
});
