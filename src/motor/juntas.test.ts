// Las dobles cuerdas de punta a punta: rondas, sonido, mástil, tablatura,
// grabadora, devolución y favoritas.
import { describe, expect, it } from "vitest";

import { ESCENARIOS } from "../../scripts/escenarios-generacion";
import { anchoDe, dibujar } from "@/components/tablatura/dibujo";
import {
  Generador,
  TODAS_LAS_NOTAS as T,
  acorde,
  crearAzar,
  dificultad,
  type Evento,
} from "@/core";
import {
  eventosDeFrase,
  leerFrase,
  mismaFrase,
  notasDeFrase,
} from "@/estado/frases";

import { escenaDelMastil, notasDeTablatura, tecnicaDe } from "./escena";
import { Grabadora } from "./grabadora";
import { Rondas } from "./rondas";
import { SonidoDeLaApp, volumenDeJuntas } from "./sonido";
import { notasEnOrden } from "./textos";

const en = (s: number, f: number) => T[(s - 1) * 18 + f];
/** Do en la 2ª cuerda con el La de la 3ª (tercera menor). */
const doble: Evento = {
  b: 0,
  d: 8,
  P: [en(2, 5)],
  n: en(2, 5),
  m: en(2, 5).m,
  t: "",
  x: "v",
  jn: 1,
  j: [en(3, 5)],
};

/** Bend de Re a Mi en la 3ª cuerda, con el Mi de la 2ª quieto. */
const unisono: Evento = {
  ...doble,
  n: en(3, 7),
  m: 64,
  x: "b",
  j: [en(2, 5)],
};
/** Las cuerdas 1 y 2 estiradas un tono en el traste 8. */
const dosBends: Evento = {
  ...doble,
  n: en(1, 8),
  m: 74,
  x: "b",
  jd: 1,
  j: [{ ...en(2, 8), b: 69 }],
};

const rondas = (mode: string, semilla = 3) => {
  const e = structuredClone(ESCENARIOS[2]);
  const est = {
    ...e.estado,
    mode,
    dif: 9,
    df: dificultad(9),
    tec: { ...e.estado.tec, d: 1 },
    up: 0,
  };
  const g = new Generador(est, crearAzar(semilla));
  g.actualizar();
  const RO = new Rondas(
    g,
    crearAzar(semilla),
    () => est as never,
    () => {},
    crearAzar(semilla + 1),
  );
  return { RO, g };
};
const hay = (l: unknown) => (l as Evento[]).some((e) => e.j);

describe("dobles cuerdas en la tocada", () => {
  it("aparecen en Frases", () => {
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const { RO } = rondas("preg", i * 100);
      for (let R = 0; R < 60; R++) {
        RO.preparar(R);
        if (hay(RO.vueltas[R].call)) n++;
      }
    }
    // de 180 vueltas
    expect(n).toBeGreaterThan(18);
    expect(n).toBeLessThan(80);
  });

  it("aparecen en el Solo, sin cambiar sus notas", () => {
    let solos = 0;
    for (let i = 0; i < 6; i++) {
      const a = rondas("solo", i);
      const solo = a.RO.serie();
      const limpio = rondas("solo", i).g.componerSolo();
      expect(solo.map((x) => x.call.map((e) => e.n.i))).toEqual(
        limpio.map((x) => x.call.map((e) => e.n.i)),
      );
      if (solo.some((x) => hay(x.call) || hay(x.ans))) solos++;
    }
    expect(solos).toBeGreaterThan(3);
  });

  it("suenan juntas, cada cuerda más despacio que una sola", () => {
    const l: unknown[][] = [];
    const so = new SonidoDeLaApp({
      estado: () => ({ song: { g: "balada" }, tec: { v: 1 } }),
      motor: { bus: { li: "li" }, ligada: (...a: unknown[]) => l.push(a) },
    } as never);
    so.ligada([doble], 0, 1, 0.1);
    expect(l.map((a) => (a[0] as Evento[])[0].m)).toEqual([60, 64]);
    expect(l.map((a) => a[7])).toEqual([
      volumenDeJuntas(2),
      volumenDeJuntas(2),
    ]);
    expect((l[1][2] as number) - (l[0][2] as number)).toBeLessThan(0.02);
    expect(volumenDeJuntas(1)).toBe(0.9);
  });

  it("en un bend, la otra cuerda queda quieta o se estira también", () => {
    const oir = (e: Evento) => {
      const l: Evento[] = [];
      new SonidoDeLaApp({
        estado: () => ({ song: { g: "balada" }, tec: { v: 1 } }),
        motor: {
          bus: { li: "li" },
          ligada: (x: Evento[]) => l.push(x[0]),
        },
      } as never).ligada([e], 0, 1, 0.1);
      return l.map((x) => [x.n.m, x.m, x.x]);
    };
    expect(oir(unisono)).toEqual([
      [62, 64, "b"],
      [64, 64, ""],
    ]);
    expect(oir(dosBends)).toEqual([
      [67, 69, "b"],
      [72, 74, "b"],
    ]);
  });

  it("los bends con otra cuerda se escriben y se guardan en la toma", () => {
    const flechas = (e: Evento) =>
      dibujar(notasDeTablatura([e]), 600, {
        riff: false,
        oido: false,
        seleccionada: null,
      }).marcas.length;
    expect(flechas(unisono)).toBe(1);
    expect(flechas(dosBends)).toBe(2);
    const NOM = "Do Do# Re Re# Mi Fa Fa# Sol Sol# La La# Si".split(" ");
    expect(tecnicaDe(unisono, NOM)).toBe("bend al unísono hasta Mi");
    expect(tecnicaDe(dosBends, NOM)).toBe("bend de dos cuerdas hasta Re");
    const toma = (e: Evento) => {
      const G = new Grabadora();
      G.empezar(0);
      G.deLaPagina(0, e);
      return G.terminar(16)!.notas.map((n) => [n.s, n.f, n.x, n.sube]);
    };
    expect(toma(unisono)).toEqual([
      [2, 5, "", undefined],
      [3, 7, "b", undefined],
    ]);
    expect(toma(dosBends)).toEqual([
      [1, 8, "b", undefined],
      [2, 8, "b", undefined],
    ]);
  });

  it("el mástil las muestra activas y la tablatura, en la misma columna", () => {
    const E = escenaDelMastil({
      acorde: acorde("9:m"),
      siguiente: null,
      mapa: [en(2, 5), en(3, 5), en(1, 5)],
      todas: T,
      primerTraste: 0,
      suena: doble.n.i,
      juntas: doble.j!.map((n) => n.i),
      tocada: null,
      etiqueta: "nota",
      mano: 5,
      nombres: Array(12).fill("x"),
      zonaDelSolo: null,
      ultima: null,
    });
    expect(E.notas.filter((n) => n.activa).map((n) => n.i)).toEqual([
      en(2, 5).i,
      en(3, 5).i,
    ]);
    const tab = notasDeTablatura([doble]);
    const d = dibujar(tab, anchoDe(tab, 600, false), {
      riff: false,
      oido: false,
      seleccionada: null,
    });
    expect(d.notas).toHaveLength(1);
    expect(d.notas[0].cajas.map((c) => c.texto)).toEqual([5, 5]);
    expect(new Set(d.notas[0].cajas.map((c) => c.x)).size).toBe(1);
    expect(tecnicaDe(doble, [])).toBe("vibrato + dos cuerdas");
  });

  it("quedan en la toma, cada una en su cuerda", () => {
    const G = new Grabadora();
    G.empezar(0);
    G.deLaPagina(4, doble);
    expect(G.terminar(16)!.notas.map((n) => [n.b, n.s, n.f, n.x])).toEqual([
      [4, 2, 5, "v"],
      [4, 3, 5, "v"],
    ]);
  });

  it("al imitarla vale cualquiera de las dos", () => {
    const p = [[64, 60], 67];
    expect(notasEnOrden(p, [60, 67])).toContain("Te salieron las 2");
    expect(notasEnOrden(p, [64, 67])).toContain("Te salieron las 2");
    expect(notasEnOrden(p, [62, 67])).toContain("1 de 2");
  });

  it("se guardan en las favoritas; las viejas se leen igual", () => {
    const notas = notasDeFrase([doble]);
    const f = {
      id: "a",
      n: "Frase 1",
      creada: 1,
      bpm: 80,
      cancion: structuredClone(ESCENARIOS[0].estado.song),
      notas,
    };
    const leida = leerFrase(JSON.parse(JSON.stringify(f)))!;
    expect(eventosDeFrase(leida)[0].jn).toBe(1);
    const conBend = leerFrase({ ...f, notas: notasDeFrase([dosBends]) })!;
    expect(eventosDeFrase(conBend)[0].jd).toBe(1);
    const vieja = leerFrase({
      ...f,
      notas: notas.map((n) => ({ ...n, jn: undefined })),
    })!;
    expect(eventosDeFrase(vieja)[0].jn).toBeUndefined();
    expect(mismaFrase(leida.notas, vieja.notas)).toBe(false);
  });
});
