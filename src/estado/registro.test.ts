import { beforeEach, describe, expect, it } from "vitest";

import { tema, tomaVacia, type Toma } from "@/core";

import {
  MAX_ANTERIORES,
  dejarRegistro,
  hayParaGuardar,
  olvidarRegistro,
  registrada,
  tiendaRegistro,
} from "./registro";

const toma = (id: string, notas = 4): Toma => ({
  ...tomaVacia({
    id,
    n: id,
    creada: 0,
    bpm: 90,
    acomp: "banda",
    cancion: tema(0),
  }),
  notas: Array.from({ length: notas }, (_, k) => ({
    b: k * 2,
    d: 2,
    s: 1,
    f: 5,
    t: "",
    x: "",
    de: "yo",
  })),
});

beforeEach(() =>
  tiendaRegistro.setState({ vivo: null, toma: null, anteriores: [] }),
);

describe("lo que se tocó y no se guardó", () => {
  it("el último queda a mano y los de antes, un rato", () => {
    for (let k = 0; k < MAX_ANTERIORES + 3; k++) dejarRegistro(toma("r" + k));
    const s = tiendaRegistro.getState();
    expect(s.toma!.id).toBe("r7");
    expect(s.anteriores.map((t) => t.id)).toEqual([
      "r6",
      "r5",
      "r4",
      "r3",
      "r2",
    ]);
    expect(registrada("r4")!.id).toBe("r4");
    expect(registrada("r0")).toBeUndefined();
  });

  it("un par de notas sueltas no se recuerdan", () => {
    dejarRegistro(toma("a", 2));
    dejarRegistro(toma("b"));
    expect(tiendaRegistro.getState().anteriores).toEqual([]);
  });

  it("al guardarlo o descartarlo, se va", () => {
    dejarRegistro(toma("a"));
    dejarRegistro(toma("b"));
    expect(hayParaGuardar(tiendaRegistro.getState())).toBe(true);
    olvidarRegistro("b");
    expect(hayParaGuardar(tiendaRegistro.getState())).toBe(false);
    olvidarRegistro("a");
    expect(tiendaRegistro.getState().anteriores).toEqual([]);
  });
});
