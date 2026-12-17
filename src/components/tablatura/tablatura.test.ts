import { describe, expect, it } from "vitest";

import type { NotaTab } from "@/estado/tablatura";

import { anchoDe, dibujar, onda } from "./dibujo";

const n = (b: number, s: number, f: number, extra: Partial<NotaTab> = {}) =>
  ({ b, d: 4, s, f, t: "", x: "", ...extra }) as NotaTab;

describe("tablatura", () => {
  it("ocupa el ancho disponible y se estira si las notas se pisan", () => {
    const lejos = [n(0, 1, 5), n(8, 1, 7)];
    expect(anchoDe(lejos, 600, false)).toBe(600);
    const pegadas = [n(0, 1, 12), n(1, 1, 14)];
    // 26 + 32 · (11 + 11 + 2,5) / 1
    expect(anchoDe(pegadas, 300, false)).toBe(810);
    expect(anchoDe(pegadas, 300, true)).toBe(300);
  });

  it("dibuja cuerdas, barras, cuentas y cada nota en su cuerda", () => {
    const d = dibujar([n(0, 2, 5), n(16, 6, 3)], 346, {
      riff: false,
      oido: false,
      seleccionada: null,
    });
    expect(d.cuerdas).toEqual([34, 50, 66, 82, 98, 114]);
    expect(d.barras).toEqual([1, 164, 345]);
    expect(d.cuentas.map((c) => c.texto).join("")).toBe("12341234");
    expect(d.notas.map((x) => x.cajas[0].texto)).toEqual([5, 3]);
    expect(d.notas[0].cajas[0].y).toBe(50 - 9);
    expect(d.notas[1].x).toBe(176);
  });

  it("marca ligados, slides, bends y vibratos", () => {
    const d = dibujar(
      [
        n(0, 3, 5),
        n(4, 3, 7, { t: "h" }),
        n(8, 3, 9, { t: "s" }),
        n(12, 2, 7, { x: "b" }),
        n(16, 2, 5, { x: "v", d: 16 }),
      ],
      600,
      { riff: false, oido: false, seleccionada: null },
    );
    expect(d.rotulos.map((r) => r.texto)).toEqual(["h", "1 tono"]);
    expect(d.marcas).toHaveLength(4);
    expect(d.marcas[3].d).toContain("q3.5");
  });

  it("de oído no muestra las notas", () => {
    const d = dibujar([n(0, 1, 5)], 400, {
      riff: false,
      oido: true,
      seleccionada: null,
    });
    expect(d.notas).toEqual([]);
  });

  it("en los riffs: power chords, silencios, PM y la nota elegida", () => {
    const d = dibujar(
      [
        n(0, 6, 3, { id: 0, pc: true, q5: 5, pm: true }),
        n(4, 6, 3, { id: 1, pm: true }),
        n(8, 5, 0, { id: 2, mu: true }),
      ],
      500,
      { riff: true, oido: false, seleccionada: 1 },
    );
    expect(d.notas[0].cajas.map((c) => c.texto)).toEqual([3, 3, 5]);
    expect(d.notas[1].clase).toBe("se");
    expect(d.notas[2].clase).toBe("mu");
    expect(d.notas[2].cajas[0].texto).toBe("·");
    expect(d.rotulos).toEqual([{ x: 16, y: 22, texto: "PM" }]);
    expect(d.marcas[0].punteada).toBe(true);
  });

  it("la onda del vibrato", () => {
    expect(onda(0, 0, 14)).toBe("M0 0q3.5 -6 7 0q3.5 6 7 0");
  });
});
