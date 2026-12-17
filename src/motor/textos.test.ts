import { describe, expect, it } from "vitest";

import { NOTAS_SOSTENIDOS, SECCIONES_SOLO, acorde } from "@/core";

import {
  consignaDeRespuesta,
  notasEnOrden,
  posicion,
  resumenDelSolo,
  textoDeBend,
  textoDeFrase,
  textoDeNota,
  textoDeTipo,
  textoDelCierre,
  textoEnReposo,
  textoFueraDeLaVista,
} from "./textos";

const N = NOTAS_SOSTENIDOS;
const AM = acorde("9:m");

describe("textos", () => {
  it("dice qué es cada nota sobre el acorde", () => {
    expect(textoDeNota({ m: 64, f: 0 }, AM, "Am", true, N)).toBe(
      "Mi sobre Am: quinta, reposo.",
    );
    // Si sobre Am es color (novena)
    expect(textoDeNota({ m: 71, f: 12 }, AM, "Am", true, N)).toBe(
      "Si sobre Am: novena, color.",
    );
    // Fa sobre Am es tensión: bajar un traste, o ir a otra cuerda si es al aire
    expect(textoDeNota({ m: 65, f: 1 }, AM, "Am", true, N)).toBe(
      "Fa sobre Am: sexta bajada, tensión. Ahora bajá un traste, a Mi.",
    );
    expect(textoDeNota({ m: 65, f: 0 }, AM, "Am", true, N)).toMatch(
      /resolvé en otra cuerda, en Mi\.$/,
    );
    expect(textoDeNota({ m: 66, f: 2 }, AM, "Am", false, N)).toBe(
      "Fa# no está entre las notas del mapa sobre Am. Si te gustó, usala de paso.",
    );
  });

  it("posición, bend, fuera de la vista y tipo de nota", () => {
    expect(posicion(3, 9)).toBe("3ª cuerda, traste 9");
    expect(posicion(1, 0)).toBe("1ª cuerda, al aire");
    expect(textoDeBend(66, { s: 3, f: 9 }, AM, "Am", N)).toEqual({
      posicion: "3ª cuerda, traste 9, bend",
      texto: "Bend hasta Fa# sobre Am: sexta, color.",
    });
    expect(textoFueraDeLaVista(88, 17, AM, "Am", N).posicion).toBe(
      "Mi, traste 24",
    );
    expect(textoFueraDeLaVista(40, 17, AM, "Am", N)).toEqual({
      posicion: "Mi, fuera del mapa",
      texto: "Mi sobre Am: reposo. Está fuera de los trastes que se ven.",
    });
    expect(textoDeTipo(65, AM, "Am", N)).toBe(
      "Fa sobre Am: sexta bajada, y baja a Mi.",
    );
    expect(textoDeTipo(60, AM, "Am", N)).toBe("Do sobre Am: tercera menor.");
  });

  it("cómo cerró la frase", () => {
    expect(textoDeFrase(4, "r")).toBe(
      "Frase de 4 notas: cerró en reposo. Se prendió una luz en la costa.",
    );
    expect(textoDeFrase(3, "t")).toMatch(/quedó abierta, en tensión/);
  });

  it("los textos de cada modo con la banda parada", () => {
    const base = { tonica: "La", cancion: { n: "Vuelta a casa" } };
    expect(textoEnReposo({ ...base, modo: "libre" }).titulo).toBe(
      "Zapada libre",
    );
    expect(textoEnReposo({ ...base, modo: "base" })).toEqual({
      titulo: "Vuelta a casa",
      texto:
        "Todo lo demás se ajusta a estos acordes: el mapa, las frases, el solo y los riffs.",
    });
    const solo = textoEnReposo({
      ...base,
      modo: "solo",
      seccion: { n: "Cierre", t: ["Terminá en {T}."] },
    });
    expect(solo).toEqual({ titulo: "Cierre", texto: "Terminá en La." });
  });

  it("el resumen del solo", () => {
    expect(resumenDelSolo([], SECCIONES_SOLO, 9, N)).toMatch(
      /^¿Se reconocía tu idea/,
    );
    const notas = [60, 62, 64, 76, 67, 69].map((m, k) => ({
      m,
      sec: k == 3 ? 3 : 1,
    }));
    expect(resumenDelSolo(notas, SECCIONES_SOLO, 9, N)).toBe(
      `Tu nota más aguda fue Mi, en ${SECCIONES_SOLO[3].n.toLowerCase()}: justo donde tiene que estar. Terminaste en La, en casa.`,
    );
    notas[3].sec = 0;
    notas[5].m = 67;
    expect(resumenDelSolo(notas, SECCIONES_SOLO, 9, N)).toMatch(
      /probá guardarla para el clímax\. Terminaste en Sol; para cerrar del todo, buscá La\.$/,
    );
  });

  it("pregunta y respuesta", () => {
    expect(notasEnOrden([60, 62, 64], [72, 74, 76])).toBe(
      "Te salieron las 3 notas, en orden.",
    );
    expect(notasEnOrden([60, 62, 64, 65], [62, 60, 64])).toBe(
      "Te salieron 2 de 4 notas en orden.",
    );
    expect(textoDelCierre(69, AM, "Am", N)).toBe(
      "Terminaste en La sobre Am: fundamental, reposo. Suena cerrada.",
    );
    expect(consignaDeRespuesta(1, true, "La, fundamental de Am")).toEqual({
      titulo: "Te toca: cambiale el final",
      texto: "Empieza igual y termina en La, fundamental de Am.",
    });
    expect(consignaDeRespuesta(0, false, "").texto).toMatch(/^Misma frase/);
  });
});
