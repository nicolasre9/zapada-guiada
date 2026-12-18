import { describe, expect, it } from "vitest";

import { MAX_COMPASES, type NotaDeLaApp } from "@/core";

import { Grabadora, TOPE_DE_NOTA } from "./grabadora";

/** Una nota del mástil en la cuerda s, traste f (afinación estándar). */
const nota = (s: number, f: number) => ({
  s,
  f,
  m: [64, 59, 55, 50, 45, 40][s - 1] + f,
});

const dePagina = (
  s: number,
  f: number,
  d: number,
  t = "",
  x = "",
): NotaDeLaApp => {
  const n = nota(s, f);
  return { d, n, m: n.m + (x == "b" ? 2 : 0), t, x };
};

describe("la grabadora", () => {
  it("empieza al principio del compás en que se pidió", () => {
    const g = new Grabadora();
    expect(g.grabando).toBe(false);
    g.empezar(37); // compás 2 (de 0), semicorchea 5
    expect(g.grabando).toBe(true);
    g.tuya(40.2, nota(3, 7));
    const r = g.terminar(48)!;
    expect(g.grabando).toBe(false);
    expect(r.compas).toBe(2);
    expect(r.notas[0].b).toBe(8);
  });

  it("redondea tus notas a la semicorchea y duran hasta la siguiente", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(0.4, nota(3, 5));
    g.tuya(1.6, nota(3, 7));
    g.tuya(5.9, nota(2, 5));
    g.tuya(30, nota(1, 0));
    const r = g.terminar(32)!;
    expect(r.notas.map((n) => [n.b, n.d, n.s, n.f, n.de])).toEqual([
      [0, 2, 3, 5, "yo"],
      [2, 4, 3, 7, "yo"],
      [6, TOPE_DE_NOTA, 2, 5, "yo"],
      [30, 2, 1, 0, "yo"],
    ]);
    expect(r.compases).toBe(2);
  });

  it("guarda las notas de la página con sus técnicas", () => {
    const g = new Grabadora();
    g.empezar(16);
    g.deLaPagina(16, dePagina(3, 5, 2));
    g.deLaPagina(18, dePagina(3, 7, 2, "h"));
    g.deLaPagina(20, dePagina(2, 8, 6, "", "b"));
    const r = g.terminar(32)!;
    expect(r.notas).toEqual([
      { b: 0, d: 2, s: 3, f: 5, t: "", x: "", de: "pagina" },
      { b: 2, d: 2, s: 3, f: 7, t: "h", x: "", de: "pagina" },
      { b: 4, d: 6, s: 2, f: 8, t: "", x: "b", de: "pagina" },
    ]);
  });

  it("ninguna nota pisa a la que sigue en su cuerda; si caen juntas, queda la tuya", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.deLaPagina(0, dePagina(3, 5, 8));
    g.tuya(4, nota(3, 9));
    g.deLaPagina(8, dePagina(2, 5, 2));
    g.tuya(8.2, nota(2, 7));
    const r = g.terminar(16)!;
    expect(r.notas.map((n) => [n.b, n.d, n.s, n.f, n.de])).toEqual([
      [0, 4, 3, 5, "pagina"],
      [4, 4, 3, 9, "yo"],
      [8, 8, 2, 7, "yo"],
    ]);
  });

  it("lo de antes de empezar no cuenta; sin notas no queda nada", () => {
    const g = new Grabadora();
    g.tuya(3, nota(1, 0));
    expect(g.terminar(16)).toBeNull();
    g.empezar(16);
    g.tuya(14, nota(1, 0));
    expect(g.terminar(32)).toBeNull();
  });

  it("los compases vacíos del final no se guardan", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(1, nota(1, 3));
    const r = g.terminar(64)!;
    expect(r.compases).toBe(1);
    expect(r.notas[0].d).toBe(TOPE_DE_NOTA);
  });

  it("una nota al final dura al menos una semicorchea", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(15.8, nota(1, 3));
    const r = g.terminar(16)!;
    expect(r.notas[0]).toMatchObject({ b: 16, d: 1 });
    expect(r.compases).toBe(2);
  });

  it("avisa cuando la toma llegó a su largo máximo", () => {
    const g = new Grabadora();
    g.empezar(32);
    expect(g.llena(32 + MAX_COMPASES * 16 - 1)).toBe(false);
    expect(g.llena(32 + MAX_COMPASES * 16)).toBe(true);
    g.tuya(32 + MAX_COMPASES * 16, nota(1, 0));
    g.tuya(33, nota(1, 0));
    expect(g.terminar(32 + MAX_COMPASES * 16)!.notas).toHaveLength(1);
  });

  it("cancelar no guarda nada", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(1, nota(1, 3));
    g.cancelar();
    expect(g.grabando).toBe(false);
    expect(g.terminar(16)).toBeNull();
  });
});
