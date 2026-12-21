import { describe, expect, it } from "vitest";

import {
  MAX_COMPASES,
  leerToma,
  tema,
  tomaVacia,
  type NotaDeLaApp,
} from "@/core";

import {
  Grabadora,
  TOPE_DE_NOTA,
  doblarSuelta,
  llegadaDe,
  sumarSuelta,
} from "./grabadora";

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

  it("tres notas rápidas, dos en la misma cuerda: quedan las tres", () => {
    const g = new Grabadora();
    g.empezar(0);
    // a 66 BPM, 60 ms entre nota y nota: las tres en la misma semicorchea
    g.tuya(4, nota(6, 5));
    g.tuya(4.2, nota(5, 5));
    g.tuya(4.4, nota(6, 8));
    expect(g.cuantas).toBe(3);
    const r = g.terminar(16)!;
    expect(r.notas.map((n) => [n.b, n.s, n.f])).toEqual([
      [4, 5, 5],
      [4, 6, 5],
      [5, 6, 8],
    ]);
  });

  it("un ligado rápido en una cuerda no pierde notas ni cambia el orden", () => {
    const g = new Grabadora();
    g.empezar(0);
    for (const [st, f] of [
      [4, 5],
      [4.2, 7],
      [4.4, 8],
      [5, 10],
    ])
      g.tuya(st, nota(1, f));
    expect(g.terminar(16)!.notas.map((n) => [n.b, n.f])).toEqual([
      [4, 5],
      [5, 7],
      [6, 8],
      [7, 10],
    ]);
  });

  it("lo tocado en la cuenta queda en un compás de más, al principio", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(-16, nota(3, 5));
    expect(g.inicio).toBe(-16);
    g.tuya(-4.1, nota(3, 7));
    // apenas antes del primer tiempo: cae en el primer tiempo
    g.tuya(-0.3, nota(2, 5));
    g.tuya(4, nota(2, 8));
    expect(g.cuantas).toBe(4);
    expect(g.mirar(5)).toHaveLength(4);
    const r = g.terminar(16)!;
    expect(r.compas).toBe(-1);
    expect(r.compases).toBe(2);
    expect(r.notas.map((n) => n.b)).toEqual([0, 12, 16, 20]);
  });

  it("lo ya anotado se corre al sumar el compás de la cuenta", () => {
    const g = new Grabadora();
    g.empezar(0);
    // la página anota un poco antes de que suene
    g.deLaPagina(0, dePagina(2, 5, 4));
    g.tuya(-2, nota(3, 5));
    expect(g.terminar(16)!.notas.map((n) => [n.b, n.de])).toEqual([
      [14, "yo"],
      [16, "pagina"],
    ]);
  });

  it("la cuenta de las que van es la misma que la del resumen", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.deLaPagina(8, dePagina(2, 5, 2));
    g.tuya(8.2, nota(2, 7));
    g.tuya(8.3, nota(2, 8));
    const van = g.cuantas;
    expect(g.terminar(16)!.notas).toHaveLength(van);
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

describe("mirar lo que se va tocando", () => {
  it("da lo mismo que terminar, sin dejar de grabar", () => {
    const g = new Grabadora();
    g.empezar(16);
    g.tuya(16.2, nota(3, 5));
    g.deLaPagina(20, dePagina(2, 5, 4));
    g.tuya(22, nota(2, 8));
    expect(g.inicio).toBe(16);
    expect(g.cuantas).toBe(3);
    const l = g.mirar(40);
    expect(g.grabando).toBe(true);
    expect(g.terminar(40)!.notas).toEqual(l);
  });

  it("la última nota tuya crece mientras suena", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(4, nota(3, 5));
    expect(g.mirar(5)[0].d).toBe(1);
    expect(g.mirar(8)[0].d).toBe(4);
    expect(g.mirar(40)[0].d).toBe(TOPE_DE_NOTA);
  });

  it("puede mostrar solo lo último", () => {
    const g = new Grabadora();
    g.empezar(0);
    for (const b of [0, 16, 32, 48]) g.tuya(b, nota(3, 5));
    expect(g.mirar(64, 32).map((n) => n.b)).toEqual([32, 48]);
  });
});

const vacia = () =>
  tomaVacia({
    id: "r",
    n: "x",
    creada: 0,
    bpm: 90,
    acomp: "clic",
    cancion: tema(0),
  });

describe("tocar con la banda parada", () => {
  it("cada nota cae según cuánto tardó y corta a la anterior", () => {
    let t = sumarSuelta(vacia(), nota(3, 5), null)!;
    t = sumarSuelta(t, nota(3, 7), 3.8)!;
    t = sumarSuelta(t, nota(2, 5), 2.1)!;
    expect(t.notas.map((n) => [n.b, n.d, n.s, n.f])).toEqual([
      [0, 4, 3, 5],
      [4, 2, 3, 7],
      [6, TOPE_DE_NOTA, 2, 5],
    ]);
    expect(t.compases).toBe(1);
    expect(leerToma(t)).toEqual(t);
  });

  it("un silencio largo cuenta como un compás", () => {
    let t = sumarSuelta(vacia(), nota(3, 5), null)!;
    t = sumarSuelta(t, nota(3, 7), 900)!;
    expect(t.notas[1].b).toBe(16);
  });

  it("dos a la vez: un acorde, o una detrás de otra en la misma cuerda", () => {
    let t = sumarSuelta(vacia(), nota(3, 5), null)!;
    t = sumarSuelta(t, nota(2, 5), 0.2)!;
    t = sumarSuelta(t, nota(2, 8), 0.2)!;
    expect(t.notas.map((n) => [n.b, n.s])).toEqual([
      [0, 2],
      [0, 3],
      [1, 2],
    ]);
    expect(leerToma(t)).toEqual(t);
  });

  it("después de tocar con la banda, sigue en un compás nuevo", () => {
    const t = sumarSuelta(
      {
        ...sumarSuelta(vacia(), nota(3, 5), null)!,
        compases: 3,
      },
      nota(1, 5),
      null,
    )!;
    expect(t.notas[1].b).toBe(48);
    expect(t.compases).toBe(4);
  });

  it("si ya no entra, avisa", () => {
    const t = {
      ...sumarSuelta(vacia(), nota(3, 5), null)!,
      compases: MAX_COMPASES,
    };
    expect(sumarSuelta(t, nota(1, 5), null)).toBeNull();
  });
});

describe("lo que tocás en tu guitarra", () => {
  it("un ligado en la misma cuerda es hammer-on, pull-off o slide; en otra, púa", () => {
    expect(llegadaDe(nota(3, 5), nota(3, 7), true)).toBe("h");
    expect(llegadaDe(nota(3, 7), nota(3, 5), true)).toBe("p");
    expect(llegadaDe(nota(3, 5), nota(3, 10), true)).toBe("s");
    expect(llegadaDe(nota(3, 5), nota(2, 7), true)).toBe("");
    expect(llegadaDe(nota(3, 5), nota(3, 7), false)).toBe("");
    expect(llegadaDe(undefined, nota(3, 7), true)).toBe("");
  });

  it("se graba con sus ligados y sus bends", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(0, nota(3, 5));
    g.tuya(2, nota(3, 7), true);
    g.tuya(4, nota(2, 8));
    g.bend(nota(2, 8).m + 2);
    g.tuya(8, nota(2, 5));
    g.bend(nota(2, 5).m + 1);
    const r = g.terminar(16)!;
    expect(r.notas.map((n) => [n.b, n.s, n.f, n.t, n.x, n.sube])).toEqual([
      [0, 3, 5, "", "", undefined],
      [2, 3, 7, "h", "", undefined],
      [4, 2, 8, "", "b", undefined],
      [8, 2, 5, "", "b", 1],
    ]);
  });

  it("un bend que no se puede escribir no cambia nada", () => {
    const g = new Grabadora();
    g.empezar(0);
    g.tuya(0, nota(1, 5));
    g.bend(nota(1, 5).m + 5);
    expect(g.terminar(16)!.notas[0].x).toBe("");
  });

  it("con la banda parada, también", () => {
    let t = sumarSuelta(vacia(), nota(3, 5), null)!;
    t = sumarSuelta(t, nota(3, 7), 2, true)!;
    expect(t.notas.map((n) => n.t)).toEqual(["", "h"]);
    t = doblarSuelta(t, nota(3, 7).m + 2)!;
    expect(t.notas[1].x).toBe("b");
    expect(leerToma(t)).toEqual(t);
    expect(doblarSuelta(t, nota(3, 7).m - 1)).toBeNull();
  });
});
