import { describe, expect, it } from "vitest";

import { CANCIONES } from "../datos";
import {
  acorde,
  choque,
  desencontrados,
  kind,
  lee,
  leeUno,
  conNotas,
  nombreDeTonica,
  nombresSueltos,
  notacionDe,
  otrosTonos,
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

describe("nombres de las tónicas", () => {
  it("las teclas negras, con sus dos nombres", () => {
    expect(nombreDeTonica(3, "do")).toBe("Re# / Mib");
    expect(nombreDeTonica(10, "c")).toBe("A# / Bb");
    expect(nombreDeTonica(4, "do")).toBe("Mi");
  });
});

describe("tono", () => {
  it("detecta el tono declarado de cada canción incluida", () => {
    for (const [nombre, , r, mo, acordes] of CANCIONES)
      expect(tonoDe(lee(acordes).c), nombre).toEqual({ r, mo });
  });

  it("ninguna canción incluida tiene la guitarra en otro tono", () => {
    for (const [nombre, , r, mo, acordes] of CANCIONES)
      expect(desencontrados(lee(acordes).c, { r, mo }), nombre).toBe(false);
  });

  it("se da cuenta cuando la guitarra y los acordes no coinciden", () => {
    const c = lee("Am F C G").c;
    expect(desencontrados(c, { r: 9, mo: "menor" })).toBe(false);
    expect(desencontrados(c, { r: 0, mo: "mayor" })).toBe(false);
    expect(desencontrados(c, { r: 9, mo: "mayor" })).toBe(true);
    expect(desencontrados(c, { r: 8, mo: "menor" })).toBe(true);
    // con un acorde de afuera también: Si mayor sobre Si menor
    const d = lee("G#maj7 A Bm Bm").c;
    expect(desencontrados(d, { r: 11, mo: "mayor" })).toBe(true);
    expect(desencontrados(d, tonoDe(d))).toBe(false);
  });

  it("los otros tonos con los mismos acordes", () => {
    const l = otrosTonos(lee("Am F C G").c, { r: 9, mo: "menor" });
    expect(l).toContainEqual({ r: 0, mo: "mayor" });
    // aunque el acorde de Do no esté en la canción
    expect(
      otrosTonos(lee("Fmaj7 G Am Am").c, { r: 9, mo: "menor" }),
    ).toContainEqual({ r: 0, mo: "mayor" });
    expect(l).not.toContainEqual({ r: 9, mo: "menor" });
    for (const k of l) expect(choque(lee("Am F C G").c, k)).toBe(0);
  });

  it("nombra con bemoles los tonos que los llevan", () => {
    expect(notacionDe({ r: 5, mo: "mayor" }, "do").notas[10]).toBe("Sib");
    expect(notacionDe({ r: 9, mo: "menor" }, "do").notas[10]).toBe("La#");
    expect(notacionDe({ r: 5, mo: "mayor" }, "c").notas[10]).toBe("Bb");
  });

  it("notas y acordes van siempre en el mismo sistema", () => {
    for (const r of [0, 5, 9])
      for (const sistema of ["do", "c"] as const) {
        const n = notacionDe({ r, mo: "mayor" }, sistema);
        expect(n.cifrado).toEqual(n.notas);
      }
    expect(nombresSueltos("c")[4]).toBe("E");
    expect(nombresSueltos("do")[4]).toBe("Mi");
  });

  it("traduce las notas marcadas de un texto", () => {
    const t = "el {Mi} del final tira hacia {La}; {Sib} y {Fa#}";
    expect(conNotas(t, "do")).toBe("el Mi del final tira hacia La; Sib y Fa#");
    expect(conNotas(t, "c")).toBe("el E del final tira hacia A; Bb y F#");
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
