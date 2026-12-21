import { describe, expect, it } from "vitest";

import { curva, punto } from "./curva";
import { avanceDelSolo } from "./LineaSolo";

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

describe("la línea de tiempo del solo", () => {
  const base = { seccion: 2, elegida: 2, practicando: false, progreso: -1 };

  it("con la banda parada muestra la parte elegida, sin compás", () => {
    expect(avanceDelSolo(base, 0)).toEqual({
      parte: 2,
      enLaParte: 0,
      compas: null,
    });
    expect(avanceDelSolo({ ...base, progreso: 1e3 }, 0).compas).toBeNull();
  });

  it("cuenta los compases del solo entero y sabe en qué parte va", () => {
    // corto: cinco partes de una vuelta (cuatro compases), 20 compases
    const a = avanceDelSolo({ ...base, progreso: 2.5 }, 0);
    expect(a).toEqual({ parte: 2, enLaParte: 0.5, compas: { n: 11, de: 20 } });
    // largo: 2, 2, 1, 2, 1 vueltas; a las 4,25 vueltas va en la subida
    const l = avanceDelSolo({ ...base, progreso: 4.25 }, 1);
    expect(l.parte).toBe(2);
    expect(l.compas).toEqual({ n: 18, de: 32 });
  });

  it("practicando una parte, el compás se cuenta dentro de ella", () => {
    const p = { ...base, practicando: true, elegida: 3 };
    // la parte 3 del largo dura dos vueltas: ocho compases, y se repite
    expect(avanceDelSolo({ ...p, progreso: 9.5 }, 1)).toEqual({
      parte: 3,
      enLaParte: 0.75,
      compas: { n: 7, de: 8 },
    });
  });
});
