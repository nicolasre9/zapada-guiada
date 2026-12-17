import { describe, expect, it } from "vitest";

import { acorde } from "../teoria/acordes";
import { cuerdasDelGolpe } from "./golpes";

// La menor abierto: la 6ª no se toca.
const AM = [-1, 0, 2, 2, 1, 0];

describe("qué cuerdas toca cada golpe", () => {
  const am = acorde("9:m");

  it("el rasgueo baja por todas y sube por las cuatro agudas", () => {
    expect(cuerdasDelGolpe("R", 0, AM, am)).toEqual([
      [1, 0],
      [2, 2],
      [3, 2],
      [4, 1],
      [5, 0],
    ]);
    expect(cuerdasDelGolpe("R", 1, AM, am).map(([x]) => x)).toEqual([
      5, 4, 3, 2,
    ]);
    expect(cuerdasDelGolpe("K", 0, AM, am).map(([x]) => x)).toEqual([
      2, 3, 4, 5,
    ]);
  });

  it("el bajo es la cuerda más grave que suena; los números, esa cuerda", () => {
    expect(cuerdasDelGolpe("B", 0, AM, am)).toEqual([[1, 0]]);
    expect(cuerdasDelGolpe("3", 0, AM, am)).toEqual([[3, 2]]);
    expect(cuerdasDelGolpe("1", 0, AM, am)).toEqual([[5, 0]]);
    expect(cuerdasDelGolpe(".", 0, AM, am)).toEqual([]);
  });

  it("las quintas van en la 6ª, o en la 5ª si la fundamental queda alta", () => {
    expect(cuerdasDelGolpe("O", 0, AM, am)).toEqual([
      [0, 5],
      [1, 7],
      [2, 7],
    ]);
    expect(cuerdasDelGolpe("M", 0, AM, am)).toEqual([
      [0, 5],
      [1, 7],
    ]);
    // Re: traste 5 de la 5ª
    expect(cuerdasDelGolpe("O", 0, AM, acorde("2:M"))).toEqual([
      [1, 5],
      [2, 7],
      [3, 7],
    ]);
    expect(cuerdasDelGolpe("Z", 0, AM, am)).toEqual([
      [0, 5],
      [1, 9],
    ]);
  });
});
