import { describe, expect, it } from "vitest";

import { CANCIONES, dificultad, nivelDelMapa, tema } from "@/core";
import { porDefecto } from "@/estado/zapada";
import { enMedidor } from "@/estado/microfono";

import {
  buscarTemas,
  enLista,
  enNivel,
  esNivel,
  gruposDeTemas,
  nombreDelTono,
  textoDelNivel,
  textoDelTema,
  textoDelTempo,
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
    expect(nombreDelTono(t, "do")).toBe("La menor");
    expect(nombreDelTono(t, "c")).toBe("A menor");
    // La menor: las tres de base son La, Do y Re
    expect(textoDelNivel(0, t, "do")).toMatch(
      /^La, Do y Re, en todo el mástil/,
    );
    expect(textoDelNivel(1, t, "do")).toMatch(/^Sumás Mi y Sol\./);
    for (const i of [0, 1, 2, 3])
      expect(textoDelNivel(i, t, "do")).not.toBe("");
  });

  it("describe la canción por su texto, o por compases y tono", () => {
    const t = tema(0);
    expect(textoDelTema(t, "do")).toBe(t.t);
    expect(textoDelTema({ ...t, t: "" }, "do")).toBe(
      `${t.c.length} compases en La menor.`,
    );
  });

  it("agrupa las canciones: primero las propias, después por género", () => {
    const g = gruposDeTemas([{ ...tema(0), n: "La mía" }], "do");
    expect(g[0]).toEqual({
      nombre: "Mis canciones",
      temas: [{ valor: "m0", nombre: "La mía", tono: "La menor", bpm: 66 }],
    });
    const incluidas = g.slice(1).flatMap((x) => x.temas);
    expect(incluidas).toHaveLength(CANCIONES.length);
    for (const t of incluidas) {
      expect(t.tono).not.toBe("");
      expect(t.bpm).toBeGreaterThan(0);
    }
    expect(gruposDeTemas([], "do")[0].nombre).not.toBe("Mis canciones");
  });

  it("busca canciones por nombre, tono o género, sin mirar tildes", () => {
    const g = gruposDeTemas([{ ...tema(0), n: "Canción mía" }], "do");
    expect(buscarTemas(g, "")).toEqual(g);
    const mia = buscarTemas(g, "  CANCION mi");
    expect(mia).toHaveLength(1);
    expect(mia[0].temas.map((t) => t.valor)).toEqual(["m0"]);
    // por tono
    const enLa = buscarTemas(g, "la menor").flatMap((x) => x.temas);
    expect(enLa.length).toBeGreaterThan(0);
    expect(enLa.every((t) => t.tono == "La menor")).toBe(true);
    // por género: el grupo entero
    const genero = g[1];
    expect(buscarTemas(g, genero.nombre)).toContainEqual(genero);
    expect(buscarTemas(g, "zzz")).toEqual([]);
  });

  it("la dificultad se nombra por nivel, o queda a medida", () => {
    expect(esNivel(4, dificultad(4))).toBe(true);
    expect(textoDificultad({ dif: 4, df: dificultad(4), lvl: 1 })).toBe(
      "4 de 10, fácil",
    );
    const df = { ...dificultad(4), n: 5 };
    expect(textoDificultad({ dif: 4, df, lvl: 1 })).toBe("A medida");
    // las notas del mapa también son parte del nivel
    expect(textoDificultad({ dif: 4, df: dificultad(4), lvl: 3 })).toBe(
      "A medida",
    );
  });

  it("el nivel mueve las notas del mapa, de tres a la escala completa", () => {
    const mapa = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(nivelDelMapa);
    expect(mapa).toEqual([0, 0, 1, 1, 1, 2, 2, 3, 3, 3]);
    // los valores iniciales (nivel 4, cinco notas) ya están en nivel
    const d = porDefecto();
    expect(enNivel(d)).toBe(true);
    expect(nivelDelMapa(0)).toBe(0);
    expect(nivelDelMapa(99)).toBe(3);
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

describe("el tempo en el selector de canciones", () => {
  it("la de ahora dice el que está en uso y, si cambió, el original", () => {
    expect(textoDelTempo(76, null)).toBe("76 BPM");
    expect(textoDelTempo(66, 66)).toBe("66 BPM en uso");
    expect(textoDelTempo(66, 67)).toBe("67 BPM en uso · original 66");
  });
});
