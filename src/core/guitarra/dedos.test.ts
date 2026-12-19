import { describe, expect, it } from "vitest";

import { dedoDe, manoDeZona, manoInicial, moverMano } from "./dedos";

/** Los trastes de la pentatónica de La menor en la posición del 5. */
const CAJA = [5, 8, 5, 8, 5, 7, 5, 7, 5, 7, 5, 8];

describe("los dedos", () => {
  it("un dedo por traste; al aire, ninguno", () => {
    expect([5, 6, 7, 8].map((f) => dedoDe(f, 5))).toEqual([1, 2, 3, 4]);
    expect(dedoDe(0, 5)).toBe(0);
  });

  it("se estira uno para cada lado; más lejos no llega", () => {
    expect(dedoDe(4, 5)).toBe(1);
    expect(dedoDe(9, 5)).toBe(4);
    expect(dedoDe(3, 5)).toBeNull();
    expect(dedoDe(10, 5)).toBeNull();
  });

  it("la mano no se mueve si alcanza la nota", () => {
    for (const f of [0, 5, 6, 7, 8]) expect(moverMano(5, f, CAJA)).toBe(5);
  });

  it("si no llega, va adonde alcance más notas, y la nota siempre tiene dedo", () => {
    expect(moverMano(10, 7, CAJA)).toBe(5);
    for (let mano = 1; mano < 15; mano++)
      for (let f = 1; f <= 17; f++)
        expect(dedoDe(f, moverMano(mano, f, CAJA))).toBeGreaterThan(0);
  });

  it("para empezar, donde está la caja", () => {
    expect(manoInicial(CAJA)).toBe(5);
    expect(manoInicial([])).toBe(5);
  });

  it("la zona de una frase dice dónde se para la mano", () => {
    expect(manoDeZona([7, 8, 10])).toBe(7);
    expect(manoDeZona([0, 1, 3])).toBe(1);
    expect(manoDeZona([0])).toBeNull();
    expect(manoDeZona([3, 12])).toBeNull();
  });
});
