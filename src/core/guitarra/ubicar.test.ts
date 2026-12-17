import { describe, expect, it } from "vitest";

import { mano, ubicarNota, type NotaOida } from "./ubicar";

// El Mi agudo (MIDI 64): 1ª al aire, 2ª traste 5, 3ª traste 9, 4ª traste 14.
const MI = [
  { s: 1, f: 0 },
  { s: 2, f: 5 },
  { s: 3, f: 9 },
  { s: 4, f: 14 },
];

const oidas = (...l: [number, number][]): NotaOida[] =>
  l.map(([s, f], k) => ({ s, f, t: 10 + k * 0.5 }));

describe("ubicar la nota del micrófono", () => {
  it("sin notas recientes, cerca de la 3ª cuerda en el traste 7", () => {
    expect(ubicarNota(MI, [], 100)).toEqual({ s: 3, f: 9 });
  });

  it("con la mano en la zona del traste 9, el Mi es el de la 3ª cuerda", () => {
    const r = oidas([4, 7], [3, 7], [2, 8], [3, 9], [2, 10]);
    expect(ubicarNota(MI, r, 13)).toEqual({ s: 3, f: 9 });
  });

  it("una nota que salta no mueve la mano: cuentan las anteriores", () => {
    // venía en la zona del 9 y tocó una al aire suelta
    const r = oidas([3, 7], [2, 8], [3, 9], [1, 0]);
    expect(ubicarNota(MI, r, 13)).toEqual({ s: 3, f: 9 });
  });

  it("con la mano en la quinta posición, el de la 2ª cuerda", () => {
    const r = oidas([3, 5], [2, 6], [3, 7], [2, 5]);
    expect(ubicarNota(MI, r, 13)).toEqual({ s: 2, f: 5 });
  });

  it("con la mano junto a la cejuela, la cuerda al aire", () => {
    const r = oidas([2, 1], [3, 2], [2, 3], [1, 3]);
    expect(ubicarNota(MI, r, 13)).toEqual({ s: 1, f: 0 });
  });

  it("entre dos igual de cómodas, la que muestra el mapa", () => {
    const r = oidas([3, 7], [3, 7]);
    const dos = [
      { s: 3, f: 6 },
      { s: 3, f: 8 },
    ];
    expect(ubicarNota(dos, r, 11, (p) => p.f == 8)).toEqual({ s: 3, f: 8 });
    expect(ubicarNota(dos, r, 11, (p) => p.f == 6)).toEqual({ s: 3, f: 6 });
  });

  it("las notas viejas se olvidan", () => {
    const r = oidas([3, 5], [2, 6], [3, 7], [2, 5]);
    expect(mano(r, 100).centro).toBe(7);
  });

  it("la mano abarca al menos cuatro trastes", () => {
    const m = mano(oidas([3, 7], [3, 7]), 11);
    expect(m.hasta - m.desde).toBe(3);
  });
});
