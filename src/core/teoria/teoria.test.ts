import { describe, expect, it } from "vitest";

import { CANCIONES } from "../datos";
import {
  acorde,
  kind,
  lee,
  leeUno,
  notacionDe,
  propios,
  tonoDe,
} from "./index";

describe("cifrado", () => {
  it.each([
    ["Am", "9:m"],
    ["F#m7", "6:m7"],
    ["Bbmaj7", "10:j"],
    ["Sol7", "7:7"],
    ["Rem", "2:m"],
    ["Do#", "1:M"],
    ["C/E", "0:M"],
    ["Asus4", "9:s4"],
    ["Bm7b5", "11:h"],
  ])("%s → %s", (w, id) => expect(leeUno(w)).toBe(id));

  it("no entiende lo que no es un acorde", () => {
    expect(leeUno("hola")).toBeNull();
    expect(leeUno("H")).toBeNull();
  });

  it("lee repeticiones, % y separadores", () => {
    expect(lee("Am | F  C x2 | %").c).toEqual([
      "9:m",
      "5:M",
      "0:M",
      "0:M",
      "0:M",
    ]);
    expect(lee("Am - F - C").c).toEqual(["9:m", "5:M", "0:M"]);
  });

  it("separa lo que no entiende y recorta a 32 compases", () => {
    const r = lee("Am zz F x40");
    expect(r.mal).toEqual(["zz"]);
    expect(r.c).toHaveLength(17);
    expect(lee("Am x16 F x16 C x16").mas).toBe(true);
  });
});

describe("tono", () => {
  it("detecta el tono declarado de cada canción incluida", () => {
    for (const [nombre, , r, mo, acordes] of CANCIONES)
      expect(tonoDe(lee(acordes).c), nombre).toEqual({ r, mo });
  });

  it("nombra con bemoles los tonos que los llevan", () => {
    expect(notacionDe({ r: 5, mo: "mayor" }).notas[10]).toBe("Sib");
    expect(notacionDe({ r: 9, mo: "menor" }).notas[10]).toBe("La#");
  });

  it("los acordes propios de Do mayor", () => {
    expect(propios({ r: 0, mo: "mayor" })).toEqual([
      "0:M",
      "2:m",
      "4:m",
      "5:M",
      "7:M",
      "9:m",
      "11:d",
    ]);
  });
});

describe("notas sobre un acorde", () => {
  const am = acorde("9:m");
  it("La, Do y Mi son reposo sobre Am", () => {
    expect([69, 72, 76].map((m) => kind(m, am))).toEqual(["r", "r", "r"]);
  });
  it("Si bemol (medio tono arriba de La) es tensión", () => {
    expect(kind(70, am)).toBe("t");
  });
  it("Si es color", () => {
    expect(kind(71, am)).toBe("c");
  });
});
