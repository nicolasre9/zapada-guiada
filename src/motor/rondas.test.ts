import { describe, expect, it } from "vitest";

import { ESCENARIOS } from "../../scripts/escenarios-generacion";
import { Generador, crearAzar, nuevoRiff, type Riff } from "@/core";

import { CONSIGNAS, Rondas, type EstadoRondas } from "./rondas";

const crear = (mode: string, o: Partial<EstadoRondas> = {}) => {
  const e = ESCENARIOS[2];
  const est = {
    ...structuredClone(e.estado),
    mode,
    dif: 4,
    up: 0,
    riff: null as Riff | null,
    ...o,
  };
  const g = new Generador(est, crearAzar(e.semilla));
  g.actualizar();
  if (mode == "riff") est.riff = nuevoRiff(g);
  const subidas: number[] = [];
  const RO = new Rondas(
    g,
    crearAzar(e.semilla),
    () => est,
    (d) => {
      subidas.push(d);
      est.dif = d;
    },
  );
  return { est, g, RO, subidas };
};

describe("las rondas", () => {
  it("en Frases: imitala, cambiale el final, contestá, y otra frase", () => {
    const { RO } = crear("preg");
    for (let R = 0; R < 6; R++) RO.preparar(R);
    expect([0, 1, 2, 3, 4, 5].map((R) => RO.vueltas[R].k)).toEqual([
      0, 1, 2, 0, 1, 2,
    ]);
    // la imitación repite el ritmo de la pregunta (las notas se acomodan a los acordes)
    const v = RO.vueltas[0];
    expect(v.ans!.map((n) => n.d)).toEqual(v.call!.map((n) => n.d));
    // a la cuarta, otra frase de base
    expect(RO.vueltas[3].call).not.toEqual(RO.vueltas[0].call);
    // cada vuelta avanza cuatro compases por la canción
    expect(RO.vueltas[1].bo).toBe(4 % RO["g"].estado.song.c.length);
  });

  it("repetir sostiene la frase; con subir, cada frase nueva es más difícil", () => {
    const a = crear("preg");
    a.RO.repetir = true;
    for (let R = 0; R < 7; R++) a.RO.preparar(R);
    expect(a.RO.vueltas[6].call).toEqual(a.RO.vueltas[0].call);
    const b = crear("preg", { up: 1 });
    for (let R = 0; R < 7; R++) b.RO.preparar(R);
    expect(b.subidas).toEqual([5, 6]);
  });

  it("forzar cambia en la próxima vuelta", () => {
    const { RO } = crear("preg");
    RO.preparar(0);
    RO.forzar = true;
    RO.preparar(1);
    expect(RO.vueltas[1].k).toBe(0);
    expect(RO.forzar).toBe(false);
    expect(RO.vueltas[1].call).not.toEqual(RO.vueltas[0].call);
  });

  it("en Libre, la consigna pedida con la banda parada es con la que arranca", () => {
    const { RO } = crear("libre", { lvl: 0 });
    const a = RO.pedirConsigna();
    const b = RO.pedirConsigna();
    // pedir otra da otra distinta
    expect(b).not.toBe(a);
    RO.quieta();
    RO.preparar(0);
    expect(RO.vueltas[0].con).toBe(b);
    expect(RO.pedida).toBeNull();
    // y dura sus dos vueltas, como cualquier otra
    RO.preparar(1);
    expect(RO.vueltas[1].con).toBe(b);
  });

  it("en Libre, una consigna cada dos vueltas, sin repetir la anterior", () => {
    const { RO } = crear("libre", { lvl: 0 });
    for (let R = 0; R < 10; R++) RO.preparar(R);
    for (let R = 0; R < 10; R++) {
      expect(CONSIGNAS).toContain(RO.vueltas[R].con);
      expect(RO.vueltas[R].con![2]).toBe(0);
      if (R % 2) expect(RO.vueltas[R].con).toBe(RO.vueltas[R - 1].con);
      else if (R) expect(RO.vueltas[R].con).not.toBe(RO.vueltas[R - 1].con);
    }
  });

  it("en Libre se sabe en cuántas vueltas cambia la consigna", () => {
    const { RO } = crear("libre", { lvl: 0 });
    RO.preparar(0);
    expect(RO.vueltasDeLaConsigna(0)).toBe(2);
    // pedir otra la cambia en la vuelta que sigue
    RO.forzar = true;
    expect(RO.vueltasDeLaConsigna(0)).toBe(1);
    RO.forzar = false;
    RO.preparar(1);
    expect(RO.vueltasDeLaConsigna(0)).toBe(2);
    expect(RO.vueltasDeLaConsigna(1)).toBe(1);
    RO.preparar(2);
    expect(RO.vueltasDeLaConsigna(1)).toBe(1);
    expect(RO.vueltasDeLaConsigna(2)).toBe(2);
    // con la que sigue ya preparada, manda esa
    RO.forzar = true;
    RO.preparar(3);
    expect(RO.vueltasDeLaConsigna(2)).toBe(1);
    // la pedida también dura dos vueltas
    expect(RO.vueltasDeLaConsigna(3)).toBe(2);
    RO.preparar(4);
    expect(RO.vueltas[4].con).toBe(RO.vueltas[3].con);
    expect(RO.vueltasDeLaConsigna(4)).toBe(1);
    RO.preparar(5);
    expect(RO.vueltas[5].con).not.toBe(RO.vueltas[4].con);
  });

  it("en Solo, las vueltas del solo; practicando, solo la sección elegida", () => {
    const { RO } = crear("solo");
    RO.componer();
    const solo = RO.solo!;
    for (let R = 0; R < solo.length; R++) RO.preparar(R);
    expect(Object.values(RO.vueltas)).toEqual(solo);
    RO.seccion = 2;
    RO.practicando = true;
    RO.vueltas = {};
    for (let R = 0; R < 5; R++) RO.preparar(R);
    for (let R = 0; R < 5; R++) expect(RO.vueltas[R].sec).toBe(2);
    expect(RO.ventanaSiguiente(0)).toBe(RO.serie()[1 % RO.serie().length].bo);
  });

  it("en Riffs, los dos medios; parado, lo que se muestra", () => {
    const { RO, g } = crear("riff");
    RO.preparar(0);
    const v = RO.vueltas[0];
    expect(v.call!.length).toBeGreaterThan(0);
    expect(v.ans!.length).toBeGreaterThan(0);
    RO.quieta();
    expect(Object.keys(RO.vueltas)).toEqual(["-1"]);
    expect(RO.vueltas[-1].bo).toBe(g.bo);
    const p = crear("preg");
    p.RO.quieta();
    expect(p.RO.vueltas[-1]).toMatchObject({ bo: 0, k: 1, call: p.RO.base });
    const s = crear("solo");
    s.RO.seccion = 1;
    s.RO.quieta();
    expect(s.RO.vueltas[-1].sec).toBe(1);
    expect(s.g.bo).toBe(s.RO.vueltas[-1].bo);
    const b = crear("base");
    b.RO.quieta();
    expect(b.RO.vueltas).toEqual({});
  });
});
