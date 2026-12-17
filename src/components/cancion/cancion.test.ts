import { describe, expect, it } from "vitest";

import { tema } from "@/core";

import { avisoDeLectura, escrito, infoDe } from "./DatosCancion";

describe("datos de la canción", () => {
  it("escribe los acordes con x2 para los compases repetidos", () => {
    expect(
      escrito({ c: ["9:m", "9:m", "5:M", "0:M"], k: { r: 9, mo: "menor" } }),
    ).toBe("Am x2  F  C");
  });

  it("usa bemoles en los tonos con bemoles", () => {
    expect(escrito({ c: ["10:M", "3:M"], k: { r: 10, mo: "mayor" } })).toBe(
      "Bb  Eb",
    );
    expect(escrito({ c: ["10:M"], k: { r: 6, mo: "mayor" } })).toBe("A#");
  });

  it("cuenta los compases y dice el tono", () => {
    const s = tema(0);
    expect(infoDe(s)).toMatch(/^\d+ compases\. Está en /);
    expect(infoDe({ ...s, a: 1, c: ["9:m"] })).toMatch(
      /^1 compás\. Por los acordes, parece estar en /,
    );
  });

  it("avisa lo que no entiende al leer", () => {
    expect(avisoDeLectura("").error).toBe("Escribí al menos un acorde.");
    expect(avisoDeLectura("hola").error).toMatch(/No encontré acordes/);
    const r = avisoDeLectura("Am F zz C");
    expect(r.acordes).toHaveLength(3);
    expect(r.nota).toBe("No entendí: zz. ");
    expect(avisoDeLectura(Array(40).fill("Am").join(" ")).nota).toMatch(
      /Entran 32 compases/,
    );
  });
});
