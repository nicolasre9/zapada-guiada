import { describe, expect, it } from "vitest";

import { AYUDA_MODOS, AYUDA_TECNICAS, TIPOS_DE_NOTA } from "./textos";

describe("textos de la ayuda", () => {
  it("hay ayuda para cada modo", () => {
    for (const m of ["libre", "preg", "solo", "riff", "base"] as const) {
      expect(AYUDA_MODOS[m].titulo).not.toBe("");
      expect(AYUDA_MODOS[m].pasos.length).toBeGreaterThan(2);
    }
    expect(AYUDA_MODOS.preg.titulo).toBe("Contestar frases");
    // las tomas se explican en Libre, con el tope de verdad
    expect(AYUDA_MODOS.libre.pasos.join(" ")).toMatch(
      /<b>Guardar toma<\/b>.*Corrida.*hasta \d+/,
    );
  });

  it("las cinco técnicas traen su dibujo", () => {
    expect(AYUDA_TECNICAS.map((t) => t.k)).toEqual(["h", "p", "s", "b", "v"]);
    for (const t of AYUDA_TECNICAS) expect(t.trazo).toMatch(/^M\d/);
    // el vibrato es una onda de varios tramos
    expect(AYUDA_TECNICAS[4].trazo.match(/q3\.5/g)?.length).toBe(10);
  });

  it("los tres tipos de nota", () => {
    expect(TIPOS_DE_NOTA.map((t) => t.k)).toEqual(["r", "c", "t"]);
  });
});
