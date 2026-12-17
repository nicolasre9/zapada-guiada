import { describe, expect, it } from "vitest";

import { curva, punto } from "./curva";

describe("mapa del solo", () => {
  it("cinco partes que ocupan el ancho, con su nombre", () => {
    const c = curva(0, 500);
    expect(c.total).toBe(5);
    expect(c.zonas.map((z) => z.nombre)).toEqual([
      "Arranque",
      "Desarrollo",
      "Subida",
      "Clímax",
      "Cierre",
    ]);
    expect(c.zonas[0]).toMatchObject({ x: 1, w: 98, m: 50 });
    expect(c.d.startsWith("M0 ")).toBe(true);
    expect(c.d.match(/C/g)).toHaveLength(6);
  });

  it("en 32 compases las partes duran distinto", () => {
    const c = curva(1, 800);
    expect(c.total).toBe(8);
    expect(c.zonas[0].w).toBe(198);
    expect(c.zonas[2].w).toBe(98);
  });

  it("el punto sigue a la banda y no se pasa del final", () => {
    const c = curva(0, 500);
    expect(punto(c, 500, 0, 0, null).cx).toBe(0);
    expect(punto(c, 500, 0, 2.5, null).cx).toBe(250);
    expect(punto(c, 500, 0, 99, null).cx).toBe(500);
    // en el centro de una parte, la altura es la energía de esa parte
    const climax = punto(c, 500, 0, 3.5, null);
    expect(climax.cy).toBeLessThan(punto(c, 500, 0, 0.5, null).cy);
  });

  it("practicando una parte, el punto da vueltas dentro de ella", () => {
    const c = curva(0, 500);
    expect(punto(c, 500, 0, 0.5, 3).cx).toBe(350);
    expect(punto(c, 500, 0, 1.5, 3).cx).toBe(350);
  });
});
