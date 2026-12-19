import { describe, expect, it } from "vitest";

import {
  insertarNota,
  ponerAdorno,
  ponerLlegada,
  ponerMarca,
  tema,
  tomaVacia,
  type Toma,
} from "@/core";

import {
  compasesPorRenglon,
  dibujarToma,
  lineaDe,
  lugarDe,
  lugarDelCursor,
  puntoDe,
  xDelCompas,
  xEnFila,
} from "./dibujo";

/** Una toma con notas [comienzo, duración, cuerda, traste]. */
function toma(compases: number, ...l: [number, number, number, number][]) {
  let t: Toma = tomaVacia({
    id: "t",
    n: "Toma 1",
    creada: 0,
    bpm: 90,
    acomp: "banda",
    cancion: tema(0),
    compases,
  });
  for (const [b, d, s, f] of l) t = insertarNota(t, { b, d, s, f })!.toma;
  return t;
}

const acordes = ["Am", "Am", "F", "G", "Am"];
const cifrado = (k: number) => acordes[k % acordes.length];

describe("la tablatura de una toma", () => {
  it("entran de uno a cuatro compases por renglón, según el ancho", () => {
    expect(compasesPorRenglon(340)).toBe(1);
    expect(compasesPorRenglon(700)).toBe(3);
    expect(compasesPorRenglon(900)).toBe(4);
    expect(compasesPorRenglon(2000)).toBe(4);
  });

  it("parte los compases en renglones y pone el acorde cuando cambia", () => {
    const d = dibujarToma(toma(5), 700, cifrado);
    expect(d.renglones.map((r) => r.desde)).toEqual([0, 3]);
    expect(d.renglones[0].compases.map((c) => c.cifrado)).toEqual([
      "Am",
      null,
      "F",
    ]);
    // el primero de cada renglón lleva su acorde, aunque no cambie
    expect(d.renglones[1].compases.map((c) => c.cifrado)).toEqual(["G", "Am"]);
  });

  it("cada nota va en su renglón, su cuerda y en orden", () => {
    const t = toma(4, [0, 4, 3, 5], [8, 4, 1, 12], [20, 4, 6, 3]);
    const d = dibujarToma(t, 450, cifrado); // dos por renglón
    const [a, b] = d.renglones;
    expect(a.notas.map((n) => n.i)).toEqual([0, 1, 2]);
    expect(b.notas).toHaveLength(0);
    expect(a.notas[0].y).toBe(lineaDe(3));
    expect(a.notas[1].x).toBeGreaterThan(a.notas[0].x);
    // el segundo compás empieza después del primero
    expect(a.notas[2].x).toBeGreaterThan(a.compases[1].x);
    // dos cifras: caja más ancha
    expect(a.notas[1].caja.w).toBeGreaterThan(a.notas[0].caja.w);
  });

  it("las mudas llevan una x", () => {
    const t = toma(1, [0, 4, 3, 5]);
    const m = ponerMarca(t, 0, "mu", true)!.toma;
    expect(dibujarToma(m, 400, cifrado).renglones[0].notas[0].caja.texto).toBe(
      "x",
    );
  });

  it("marca las llegadas, los bends y el palm mute", () => {
    let t = toma(1, [0, 4, 3, 5], [4, 4, 3, 7], [8, 4, 2, 8]);
    t = ponerLlegada(t, 1, "h")!.toma;
    t = ponerAdorno(t, 2, "b", 1)!.toma;
    const d = dibujarToma(t, 400, cifrado).renglones[0];
    expect(d.rotulos.map((r) => r.texto)).toEqual(["h", "½"]);
    expect(d.marcas).toHaveLength(2);

    let p = toma(1, [0, 2, 6, 0], [2, 2, 6, 0], [4, 2, 6, 0]);
    for (const i of [0, 1, 2]) p = ponerMarca(p, i, "pm", true)!.toma;
    const q = dibujarToma(p, 400, cifrado).renglones[0];
    expect(q.rotulos.map((r) => r.texto)).toEqual(["PM"]);
    expect(q.marcas[0].punteada).toBe(true);
  });

  it("lo que suena se ubica en su renglón", () => {
    const d = dibujarToma(toma(4), 450, cifrado);
    expect(lugarDe(d, 0)).toMatchObject({ renglon: 0 });
    expect(lugarDe(d, 40)).toMatchObject({ renglon: 1 });
    expect(lugarDe(d, 8)!.x).toBeLessThan(lugarDe(d, 9)!.x);
    expect(lugarDe(d, 64)).toBeNull();
    expect(lugarDe(d, -1)).toBeNull();
  });

  it("de un punto tocado a la semicorchea y la cuerda, y de vuelta", () => {
    const d = dibujarToma(toma(3), 450, cifrado); // dos por renglón
    for (const b of [0, 7, 15, 16, 30, 33]) {
      const l = lugarDe(d, b)!;
      expect(puntoDe(d, l.renglon, l.x + 2, lineaDe(4) - 3)).toEqual({
        b,
        s: 4,
      });
    }
    // arriba de todo y abajo de todo: la primera y la última cuerda
    expect(puntoDe(d, 0, 30, 0)!.s).toBe(1);
    expect(puntoDe(d, 0, 30, 149)!.s).toBe(6);
    // a la derecha del último compás: el final de la toma
    expect(puntoDe(d, 1, 449, 50)!.b).toBe(48);
    expect(puntoDe(d, 2, 10, 50)).toBeNull();
  });

  it("el cursor al final de la toma va después de la última semicorchea", () => {
    const d = dibujarToma(toma(2), 450, cifrado);
    const fin = lugarDelCursor(d, 32)!;
    expect(fin.renglon).toBe(0);
    expect(fin.x).toBeGreaterThan(lugarDe(d, 31)!.x);
    expect(lugarDelCursor(d, 4)).toEqual(lugarDe(d, 4));
  });

  it("corrida: un solo renglón, sin acordes, más ancho que la pantalla", () => {
    const t = toma(6, [0, 4, 3, 5], [80, 4, 2, 7]);
    const d = dibujarToma(t, 400, cifrado, true);
    expect(d.corrida).toBe(true);
    expect(d.renglones).toHaveLength(1);
    expect(d.ancho).toBeGreaterThan(400);
    expect(d.renglones[0].compases.every((c) => c.cifrado == null)).toBe(true);
    expect(d.renglones[0].notas.map((n) => n.i)).toEqual([0, 1]);
    // lo que suena y el punto tocado, en el mismo renglón
    expect(lugarDe(d, 90)).toMatchObject({ renglon: 0 });
    const l = lugarDe(d, 81)!;
    expect(puntoDe(d, 0, l.x + 1, lineaDe(2))).toEqual({ b: 81, s: 2 });
    // si entra en la pantalla, la ocupa entera
    expect(dibujarToma(toma(1), 900, cifrado, true).ancho).toBe(900);
  });
});

describe("una toma en una sola fila", () => {
  it("cada semicorchea ocupa lo mismo, también entre compases", () => {
    const t = toma(3, [0, 4, 3, 5], [15, 1, 3, 7], [16, 4, 2, 5]);
    const d = dibujarToma(t, 300, cifrado, false, true);
    expect(d.renglones).toHaveLength(1);
    const x = d.renglones[0].notas.map((n) => n.x);
    expect(x[2] - x[1]).toBeCloseTo((x[1] - x[0]) / 15);
    for (const b of [0, 15, 16, 40.5])
      expect(lugarDe(d, b)!.x).toBeCloseTo(xEnFila(b));
    expect(d.renglones[0].compases[2].x).toBe(1 + xDelCompas(2));
    // lleva los acordes
    expect(d.renglones[0].compases.map((c) => c.cifrado)).toEqual([
      "Am",
      null,
      "F",
    ]);
  });
});
