import { describe, expect, it } from "vitest";

import { NOTAS_SOSTENIDOS, SECCIONES_SOLO } from "@/core";

import {
  botones,
  compases,
  notaDelRiff,
  tablatura,
  type DatosDeLaTablatura,
} from "./vista";

const nota = (b: number, s = 1, f = 5) => ({
  b,
  d: 2,
  n: { s, f, m: 69 } as never,
});
const pregunta = [nota(0), nota(2), nota(4)];
const respuesta = [nota(32), nota(34)];

const datos = (o: Partial<DatosDeLaTablatura> = {}): DatosDeLaTablatura => ({
  modo: "preg",
  oido: false,
  riffSigueLosAcordes: false,
  vePregunta: true,
  veRespuesta: false,
  vuelta: { call: pregunta, ans: respuesta },
  corriendo: false,
  marca: null,
  sonando: null,
  elegida: null,
  cifrado: (b) => ["Am", "F", "C", "G"][b],
  secciones: SECCIONES_SOLO,
  ...o,
});

describe("la tablatura", () => {
  it("parada, muestra la pregunta", () => {
    const x = tablatura(datos());
    expect(x.lista).toBe(pregunta);
    expect(x.estado).toMatchObject({
      visible: true,
      cantidad: "3 notas",
      parado: true,
      atenuada: false,
      activa: -1,
    });
    expect(x.estado.notas).toHaveLength(3);
  });

  it("mientras contestás, la pregunta se ve atenuada", () => {
    const marca = { tipo: "paso" as const, s: 40, t: 0, sp: 0.1 };
    const x = tablatura(
      datos({ corriendo: true, marca, sonando: pregunta[1] }),
    );
    expect(x.lista).toBe(pregunta);
    expect(x.estado).toMatchObject({
      atenuada: true,
      activa: 1,
      parado: false,
    });
  });

  it("si la página contesta, muestra la respuesta", () => {
    const marca = { tipo: "paso" as const, s: 64 + 40, t: 0, sp: 0.1 };
    const x = tablatura(datos({ corriendo: true, marca, veRespuesta: true }));
    expect(x.lista).toBe(respuesta);
    expect(x.estado).toMatchObject({ atenuada: false, cantidad: "2 notas" });
  });

  it("sin pregunta a la vista se esconde y la lista no cambia", () => {
    expect(tablatura(datos({ vePregunta: false }))).toEqual({
      lista: null,
      estado: { visible: false },
    });
    expect(tablatura(datos({ vuelta: undefined }))).toEqual({
      lista: null,
      estado: { visible: true },
    });
  });

  it("de oído y en el riff no cuenta notas", () => {
    expect(tablatura(datos({ oido: true })).estado).toMatchObject({
      cantidad: "",
      oido: true,
    });
    const r = tablatura(datos({ modo: "riff", oido: true, elegida: 2 })).estado;
    expect(r).toMatchObject({
      cantidad: "",
      oido: false,
      riff: true,
      seleccionada: 2,
    });
  });

  it("en el solo nombra la sección", () => {
    const x = tablatura(
      datos({ modo: "solo", vuelta: { call: pregunta, ans: [], sec: 1 } }),
    );
    expect(x.estado.titulo).toContain(SECCIONES_SOLO[1].n);
  });
});

describe("los compases de arriba", () => {
  const c = (total: number, modo = "libre", corriendo = false) =>
    compases({
      total,
      modo,
      corriendo,
      cifrado: (b) => "C" + b,
      indice: (b) => b + 4,
    });
  it("cuatro, o los que haya", () => {
    expect(c(8).compases).toEqual(["C0", "C1", "C2", "C3"]);
    expect(c(8).numeros).toEqual([5, 6, 7, 8]);
    expect(c(8).total).toBe(8);
    expect(c(2, "base").compases).toEqual(["C0", "C1"]);
    expect(c(1, "base").compases).toEqual(["C0"]);
    expect(c(2, "base", true).compases).toHaveLength(4);
  });
  it("en Libre con la banda parada se pueden ver los que siguen", () => {
    expect(c(8).siguientes).toBe("Compases 5 a 8 de 8. Ver los que siguen");
    expect(c(8, "libre", true).siguientes).toBeNull();
    expect(c(8, "preg").siguientes).toBeNull();
    expect(c(4).siguientes).toBeNull();
  });
});

describe("los botones de la barra", () => {
  const b = (o: Partial<Parameters<typeof botones>[0]>) =>
    botones({
      modo: "preg",
      who: "turno",
      call: false,
      improvisa: false,
      demo: false,
      repetir: false,
      ...o,
    });
  it("en Frases: ver una respuesta, otra frase y repetir", () => {
    expect(b({ demo: true, repetir: true })).toEqual({
      demo: { visible: true, texto: "Contesto yo", activo: true },
      otra: { visible: true, texto: "Otra frase" },
      repetir: { visible: true, texto: "Repetir esta frase", activo: true },
    });
  });
  it("en Libre y en Riff", () => {
    expect(b({ modo: "libre", improvisa: true }).demo).toEqual({
      visible: true,
      texto: "Ahora toco yo",
      activo: true,
    });
    expect(b({ modo: "riff" }).demo.texto).toBe("Lo toco yo");
    expect(b({ modo: "riff", call: true }).demo.texto).toBe(
      "Que suene el riff",
    );
    expect(b({ modo: "riff" }).otra.texto).toBe("Otro riff");
  });
  it("en el solo que tocás vos no hay otro", () => {
    expect(b({ modo: "solo", who: "yo" }).otra.visible).toBe(false);
    expect(b({ modo: "solo" }).demo.visible).toBe(false);
  });
});

describe("la nota elegida del riff", () => {
  const e = { m: 64, mu: 1, n: { s: 5, f: 7 } };
  it("se nombra con cuerda y traste", () => {
    expect(notaDelRiff(e, false, NOTAS_SOSTENIDOS)).toEqual({
      texto: "Mi, 5ª cuerda, traste 7",
      muda: true,
    });
  });
  it("con la banda tocando, o sin nota, no se muestra", () => {
    expect(notaDelRiff(e, true, NOTAS_SOSTENIDOS)).toBeNull();
    expect(notaDelRiff(null, false, NOTAS_SOSTENIDOS)).toBeNull();
  });
});
