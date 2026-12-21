import { describe, expect, it } from "vitest";

import { GENEROS, PATRONES, tema, type Version } from "@/core";

import {
  casillero,
  elegibles,
  formaDe,
  formasDe,
  patronDe,
  textoDelAcorde,
  textoDelCambio,
} from "./compases";
import { avisoDeLectura, dondeVan, escrito, infoDe } from "./DatosCancion";

describe("datos de la canción", () => {
  it("escribe los acordes con x2 para los compases repetidos", () => {
    expect(
      escrito(
        { c: ["9:m", "9:m", "5:M", "0:M"], k: { r: 9, mo: "menor" } },
        "c",
      ),
    ).toBe("Am x2  F  C");
    expect(
      escrito(
        { c: ["9:m", "9:m", "5:M", "0:M"], k: { r: 9, mo: "menor" } },
        "do",
      ),
    ).toBe("Lam x2  Fa  Do");
  });

  it("usa bemoles en los tonos con bemoles", () => {
    expect(
      escrito({ c: ["10:M", "3:M"], k: { r: 10, mo: "mayor" } }, "c"),
    ).toBe("Bb  Eb");
    expect(escrito({ c: ["10:M"], k: { r: 6, mo: "mayor" } }, "c")).toBe("A#");
  });

  it("cuenta los compases y dice el tono", () => {
    const s = tema(0);
    expect(infoDe(s, "do")).toMatch(/^\d+ compases\. Está en /);
    expect(infoDe({ ...s, a: 1, c: ["9:m"] }, "do")).toMatch(
      /^1 compás\. Por los acordes, parece estar en /,
    );
  });

  it("avisa lo que no entiende al leer", () => {
    expect(avisoDeLectura("").error).toBe("Escribí al menos un acorde.");
    expect(avisoDeLectura("hola").error).toMatch(/No encontré acordes/);
    expect(avisoDeLectura(Array(40).fill("Am").join(" ")).nota).toMatch(
      /Entran 32 compases/,
    );
  });

  it("con algo que no entiende, no aplica nada y dice en qué compás", () => {
    const r = avisoDeLectura("La7 Re7 XYZ Mi7");
    expect(r.acordes).toEqual([]);
    expect(r.error).toMatch(/^No reconocí “XYZ” en el compás 3\. /);
    expect(r.error).toMatch(/suena la versión anterior/);
    // con repeticiones, el compás cuenta lo que repiten
    expect(avisoDeLectura("Am x4 zz | F ww").error).toMatch(
      /“zz” en el compás 5, “ww” en el 6/,
    );
    expect(avisoDeLectura("La7 Re7 La7 Mi7").error).toBeUndefined();
  });

  it("ubica cada palabra rara aunque se repita", () => {
    expect(dondeVan("zz Am zz F", ["zz", "zz"])).toEqual([
      { palabra: "zz", compas: 1 },
      { palabra: "zz", compas: 2 },
    ]);
  });
});

describe("compás por compás", () => {
  const s = {
    c: ["9:m", "5:M", "0:M", "7:M"],
    k: { r: 9, mo: "menor" as const },
    v: [0, 0, 0, 0],
  };

  it("da una forma por compás y respeta la versión elegida", () => {
    const f = formasDe(s, "c");
    expect(f).toHaveLength(4);
    expect(formaDe(f[0], 0)[0]).toBe("Am");
    // si no hay versión con atmósfera, queda la simple
    expect(formaDe([f[0][0]], 1)).toBe(f[0][0]);
  });

  it("dice qué dedos quedan apoyados al cambiar", () => {
    const [am, f, c] = formasDe(s, "c").map((v) => v[0]);
    expect(textoDelCambio(am, am)).toMatch(/sigue igual/);
    expect(textoDelCambio(am, c)).toMatch(/^Al pasar de Am a C dejá apoyado:/);
    expect(textoDelCambio(am, f)).toBe(
      "Al pasar de Am a F dejá apoyado: 2ª cuerda, traste 1. El resto se mueve alrededor.",
    );
    const x = (n: string, t: number[]): Version => [
      n,
      t,
      t.map((v) => (v > 0 ? 1 : 0)),
    ];
    expect(
      textoDelCambio(x("A", [0, 0, 2, 2, 2, 0]), x("B", [-1, 2, 4, 4, 4, 2])),
    ).toMatch(/^De A a B se mueven todos los dedos/);
  });

  it("propone primero los acordes que siguen bien al anterior", () => {
    const { lista, bien } = elegibles(s, 1);
    expect(bien).toHaveLength(3);
    expect(lista.slice(0, 3)).toEqual(bien);
    expect(bien).not.toContain("9:m");
    // un acorde fuera del tono también aparece, al final
    const otro = elegibles({ ...s, c: ["9:m", "1:M"] }, 1);
    expect(otro.lista.at(-1)).toBe("1:M");
    expect(otro.grupos.map((g) => g.titulo)).toEqual([
      "Los que mejor siguen al anterior",
      "Otros del tono",
      "De afuera del tono",
    ]);
    expect(otro.grupos[2].acordes).toEqual(["1:M"]);
    const solo = elegibles({ ...s, c: ["9:m"] }, 0);
    expect(solo.bien).toEqual([]);
    expect(solo.grupos.map((g) => g.titulo)).toEqual(["Los del tono"]);
  });

  it("cuenta qué comparte con el acorde anterior", () => {
    expect(textoDelAcorde(s, 1, "c")).toMatch(
      /Con Am, el anterior, comparte A y C\.$/,
    );
    expect(textoDelAcorde(s, 1, "do")).toMatch(
      /Con Lam, el anterior, comparte La y Do\.$/,
    );
    expect(textoDelAcorde(s, 0, "do")).toBe("Descansa. Es la casa.");
  });

  it("pinta los casilleros y usa el patrón del género si no hay propio", () => {
    expect(casillero("R", 0)).toMatchObject({
      signo: "↓",
      cuenta: "1",
      clase: "R",
    });
    expect(casillero("R", 3)).toMatchObject({
      signo: "↑",
      cuenta: "",
      clase: "R",
    });
    expect(casillero("X", 2)).toMatchObject({
      signo: "x",
      cuenta: "y",
      clase: "X",
    });
    expect(casillero("3", 4)).toMatchObject({
      signo: "3",
      cuenta: "2",
      clase: "N",
      nombre: "3ª",
    });
    expect(casillero(".", 1)).toMatchObject({
      signo: "",
      clase: "",
      nombre: "vacío",
    });
    const t = tema(0);
    expect(patronDe({ ...t, p: null })).toBe(PATRONES[GENEROS[t.g].p]);
    expect(patronDe({ ...t, p: "R..............." })).toBe("R...............");
  });
});
