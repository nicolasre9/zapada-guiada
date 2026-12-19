import { describe, expect, it } from "vitest";

import { GENEROS, MODOS } from "@/core";

import {
  AYUDAS,
  SOBRE_EL_GENERO,
  SOBRE_EL_TIPO,
  SOBRE_LA_ESCALA,
} from "./ayudas";
import { TIPOS } from "./compases";

describe("las ayudas de Canción", () => {
  it("cada una dice qué es y qué probar", () => {
    for (const a of Object.values(AYUDAS)) {
      expect(a.que.length, a.titulo).toBeGreaterThan(40);
      expect(a.probar.length, a.titulo).toBeGreaterThan(1);
    }
  });

  it("todo lo que se puede elegir tiene su explicación", () => {
    expect(Object.keys(SOBRE_LA_ESCALA).sort()).toEqual(
      Object.keys(MODOS).sort(),
    );
    expect(Object.keys(SOBRE_EL_GENERO).sort()).toEqual(
      Object.keys(GENEROS).sort(),
    );
    for (const [q] of TIPOS) expect(SOBRE_EL_TIPO[q]).toBeTruthy();
  });
});
