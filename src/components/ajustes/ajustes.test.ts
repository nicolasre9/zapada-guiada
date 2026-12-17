import { describe, expect, it } from "vitest";

import { CANCIONES, dificultad, tema } from "@/core";
import { enMedidor } from "@/estado/microfono";

import {
  enLista,
  esNivel,
  gruposDeTemas,
  nombreDelTono,
  textoDelNivel,
  textoDelTema,
  textoDificultad,
  textoZonas,
} from "./textos";

describe("textos del panel de Ajustes", () => {
  it("arma listas en castellano", () => {
    expect(enLista([])).toBe("");
    expect(enLista(["Do"])).toBe("Do");
    expect(enLista(["Do", "Mi", "Sol"])).toBe("Do, Mi y Sol");
  });

  it("nombra las notas de cada nivel con las del tono", () => {
    const t = tema(0);
    expect(nombreDelTono(t)).toBe("La menor");
    // La menor: las tres de base son La, Do y Re
    expect(textoDelNivel(0, t)).toMatch(/^La, Do y Re, en todo el mástil/);
    expect(textoDelNivel(1, t)).toMatch(/^Sumás Mi y Sol\./);
    for (const i of [0, 1, 2, 3]) expect(textoDelNivel(i, t)).not.toBe("");
  });

  it("describe la canción por su texto, o por compases y tono", () => {
    const t = tema(0);
    expect(textoDelTema(t)).toBe(t.t);
    expect(textoDelTema({ ...t, t: "" })).toBe(
      `${t.c.length} compases en La menor.`,
    );
  });

  it("agrupa las canciones: primero las propias, después por género", () => {
    const g = gruposDeTemas([{ ...tema(0), n: "La mía" }]);
    expect(g[0]).toEqual({
      nombre: "Mis canciones",
      temas: [{ valor: "m0", nombre: "La mía" }],
    });
    const incluidas = g.slice(1).flatMap((x) => x.temas);
    expect(incluidas).toHaveLength(CANCIONES.length);
    expect(gruposDeTemas([])[0].nombre).not.toBe("Mis canciones");
  });

  it("la dificultad se nombra por nivel, o queda a medida", () => {
    expect(esNivel(4, dificultad(4))).toBe(true);
    expect(textoDificultad({ dif: 4, df: dificultad(4) })).toBe(
      "4 de 10, fácil",
    );
    const df = { ...dificultad(4), n: 5 };
    expect(textoDificultad({ dif: 4, df })).toBe("A medida");
  });

  it("el medidor del micrófono va de -72 a -6 dB", () => {
    expect(enMedidor(-99)).toBe(0);
    expect(enMedidor(-72)).toBe(0);
    expect(enMedidor(-39)).toBe(50);
    expect(enMedidor(0)).toBe(100);
  });
});

describe("zonas en Ajustes", () => {
  it("explica una zona, varias o todo el mástil", () => {
    expect(textoZonas("todo")).toMatch(/distintos lugares/);
    expect(textoZonas("2")).toMatch(/más cómoda/);
    expect(textoZonas("3,4")).toMatch(/entre 7 a 10 y 9 a 12/);
    expect(textoZonas("0,3,5")).toMatch(/al aire a 3, 7 a 10 y 12 a 15/);
  });
});
