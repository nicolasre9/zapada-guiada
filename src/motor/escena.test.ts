import { describe, expect, it } from "vitest";

import { NOTAS_SOSTENIDOS, TODAS_LAS_NOTAS, acorde, kind } from "@/core";

import {
  claveDeTecnica,
  escenaDelMastil,
  escenaDelRiff,
  laQueSigue,
  notasDeTablatura,
  tecnicaDe,
  tituloDeTablatura,
  zonaDelSolo,
  type DatosDelMastil,
} from "./escena";

const AM = acorde("9:m");
// el mapa: las notas de La menor pentatónica entre los trastes 5 y 8
const ESCALA = [9, 0, 2, 4, 7];
const MAPA = TODAS_LAS_NOTAS.filter(
  (n) => n.f >= 5 && n.f <= 8 && ESCALA.includes(n.m % 12),
);
const datos = (o: Partial<DatosDelMastil> = {}): DatosDelMastil => ({
  acorde: AM,
  siguiente: null,
  mapa: MAPA,
  todas: TODAS_LAS_NOTAS,
  primerTraste: 5,
  suena: -1,
  tocada: null,
  etiqueta: "nota",
  mano: 5,
  nombres: NOTAS_SOSTENIDOS,
  zonaDelSolo: null,
  ultima: null,
  ...o,
});

describe("escena del mástil", () => {
  it("puede decir con qué dedo va cada nota, según dónde está la mano", () => {
    const { notas } = escenaDelMastil(datos({ etiqueta: "dedo", mano: 5 }));
    for (const n of notas.filter((n) => n.f >= 5))
      expect(n.etiqueta).toBe(String(n.f - 4));
    expect(notas.find((n) => n.f == 8)!.descripcion).toMatch(/, dedo 4$/);
    // con la mano lejos, no se llega
    const l = escenaDelMastil(datos({ etiqueta: "dedo", mano: 12 })).notas;
    expect(l.every((n) => n.etiqueta == "")).toBe(true);
  });

  it("muestra las notas del mapa con su función y descripción", () => {
    const { notas } = escenaDelMastil(datos());
    const reales = notas.filter((n) => !n.fantasma);
    expect(reales).toHaveLength(MAPA.length);
    const la = notas.find((n) => n.s == 6 && n.f == 5)!;
    expect(la).toMatchObject({ tipo: "r", etiqueta: "La", activa: false });
    expect(la.descripcion).toBe("La, cuerda 6, traste 5, reposo");
  });

  it("cada tensión tiene su destino un traste abajo, fantasma si no está", () => {
    // solo las La y un Fa (tensión) en la 2ª cuerda, traste 6: su Mi no está
    const mapa = TODAS_LAS_NOTAS.filter(
      (n) => (n.f >= 5 && n.f <= 8 && n.m % 12 == 9) || (n.s == 2 && n.f == 6),
    );
    const { notas, visibles } = escenaDelMastil(datos({ mapa }));
    const tensiones = notas.filter((n) => n.tipo == "t" && !n.fantasma);
    for (const t of tensiones)
      expect(notas.some((n) => n.i == t.i - 1)).toBe(true);
    // las fantasma también van a las visibles (para sugerir enlaces)
    const fantasmas = notas.filter((n) => n.fantasma).map((n) => n.i);
    const mi = TODAS_LAS_NOTAS.findIndex((n) => n.s == 2 && n.f == 5);
    expect(fantasmas).toEqual([mi]);
    const enVisibles = visibles.filter((v) => v.fantasma).map((v) => v.i);
    expect(new Set(enVisibles)).toEqual(new Set(fantasmas));
  });

  it("etiquetas por traste o grado; la que suena y la tocada se marcan", () => {
    const idx = MAPA[0].i;
    const { notas } = escenaDelMastil(datos({ etiqueta: "grado", suena: idx }));
    expect(notas.find((n) => n.i == idx)!.activa).toBe(true);
    expect(notas.find((n) => n.s == 6 && n.f == 5)!.etiqueta).toBe("1");
    const fuera = TODAS_LAS_NOTAS.findIndex((n) => n.s == 1 && n.f == 15);
    const t = escenaDelMastil(datos({ etiqueta: "traste", tocada: fuera }));
    const n = t.notas.find((x) => x.i == fuera)!;
    expect(n).toMatchObject({ fuera: true, activa: true, etiqueta: "15" });
  });

  it("marca los reposos del acorde que viene y atenúa lo lejano", () => {
    const D = acorde("2:M");
    const { notas } = escenaDelMastil(
      datos({ siguiente: D, ultima: { f: 1 } }),
    );
    for (const n of notas) {
      expect(n.proxima).toBe(kind(n.m, D) == "r");
      expect(n.tenue).toBe(Math.abs(n.f - 1) > 3);
    }
    const zona = new Set([MAPA[0].i]);
    const s = escenaDelMastil(datos({ zonaDelSolo: zona }));
    expect(s.notas.filter((n) => !n.tenue).map((n) => n.i)).toEqual([
      MAPA[0].i,
    ]);
    expect(zonaDelSolo([{ f: 5 }, { f: 8 }])).toEqual({
      desde: 4.5,
      hasta: 8.5,
    });
  });
});

describe("tablatura", () => {
  it("la técnica de la nota que suena", () => {
    expect(tecnicaDe(null, NOTAS_SOSTENIDOS)).toBe("");
    expect(tecnicaDe({ t: "h", x: "", m: 60 }, NOTAS_SOSTENIDOS)).toBe(
      "hammer-on",
    );
    expect(tecnicaDe({ t: "s", x: "b", m: 69 }, NOTAS_SOSTENIDOS)).toBe(
      "slide + bend hasta La",
    );
    // la improvisación de la página guarda la llegada en k
    expect(tecnicaDe({ k: "p", x: "v", m: 60 }, NOTAS_SOSTENIDOS)).toBe(
      "pull-off + vibrato",
    );
  });

  it("la letra de la técnica, para abrir su explicación", () => {
    expect(claveDeTecnica(null)).toBe("");
    expect(claveDeTecnica({ t: "", x: "" })).toBe("");
    expect(claveDeTecnica({ t: "s", x: "b" })).toBe("s");
    expect(claveDeTecnica({ k: "p", x: "v" })).toBe("p");
    expect(claveDeTecnica({ t: "", x: "v" })).toBe("v");
  });

  it("las notas, como las dibuja la tablatura", () => {
    const n = TODAS_LAS_NOTAS[5];
    expect(notasDeTablatura([{ b: 0, d: 2, n }])).toEqual([
      {
        b: 0,
        d: 2,
        s: n.s,
        f: n.f,
        t: "",
        x: "",
        id: undefined,
        mu: false,
        pm: false,
        pc: false,
        q5: 0,
      },
    ]);
  });

  it("el título según el modo y la mitad que suena", () => {
    const t = (o: Partial<Parameters<typeof tituloDeTablatura>[0]>) =>
      tituloDeTablatura({
        modo: "preg",
        segunda: false,
        respuesta: false,
        acordesDelRiff: null,
        oido: false,
        ...o,
      });
    expect(t({})).toBe("La frase");
    expect(t({ segunda: true })).toBe("La pregunta, para recordarla");
    expect(t({ segunda: true, respuesta: true })).toBe("Una respuesta");
    expect(t({ oido: true })).toBe("De oído: tablatura tapada");
    expect(t({ modo: "solo", seccion: "Clímax" })).toBe("Clímax");
    expect(t({ modo: "solo", seccion: "Clímax", segunda: true })).toBe(
      "La idea, para recordarla",
    );
    expect(
      t({ modo: "riff", segunda: true, acordesDelRiff: ["Em", "D"] }),
    ).toBe("Compases 3 y 4, sobre Em y D");
  });
});

describe("el mástil de Riffs", () => {
  const nota = (b: number, s: number, f: number, id: number) => ({
    b,
    d: 2,
    n: TODAS_LAS_NOTAS[(s - 1) * 18 + f],
    id,
  });
  // La, Do, Mi sobre Am y, en el segundo compás, un Sol sobre G
  const RIFF = [
    nota(0, 6, 5, 0),
    nota(4, 5, 3, 1),
    nota(8, 5, 7, 2),
    nota(16, 6, 3, 3),
    nota(20, 6, 5, 4),
  ];
  const G = acorde("7:M");
  const riff = (o = {}) =>
    escenaDelRiff({
      notas: RIFF,
      mapa: [],
      acorde: AM,
      candidata: null,
      acordeDe: (e) => (e.b >= 16 ? G : AM),
      sonando: null,
      elegida: null,
      etiqueta: "nota",
      nombres: NOTAS_SOSTENIDOS,
      ...o,
    });

  it("las notas del riff, una vez cada posición y numeradas en orden", () => {
    const { notas } = riff();
    expect(notas.map((n) => [n.s, n.f])).toEqual([
      [6, 5],
      [5, 3],
      [5, 7],
      [6, 3],
    ]);
    // la quinta repite la primera posición
    expect(notas.map((n) => n.orden)).toEqual([1, 2, 3, 4]);
  });

  it("atrás, el resto del mapa: tenue, sin número y solo en esos trastes", () => {
    const mapa = TODAS_LAS_NOTAS.filter((n) =>
      [9, 11, 0, 2, 4, 5, 7].includes(n.m % 12),
    );
    const mi = mapa.find((n) => n.s == 5 && n.f == 7)!; // ya es del riff
    const si = mapa.find((n) => n.s == 6 && n.f == 7)!;
    const { notas, delRiff, primerTraste, ultimoTraste } = riff({
      mapa,
      candidata: si.i,
    });
    expect(delRiff).toHaveLength(4);
    const fondo = notas.filter((n) => n.orden == null);
    expect(fondo.length).toBeGreaterThan(10);
    expect(fondo.some((n) => n.i == mi.i)).toBe(false);
    for (const n of fondo) {
      expect(n.f).toBeGreaterThanOrEqual(primerTraste);
      expect(n.f).toBeLessThanOrEqual(ultimoTraste);
      expect(n.tenue).toBe(n.i != si.i);
    }
    expect(fondo.find((n) => n.proxima)?.i).toBe(si.i);
  });

  it("tocar una posición del riff elige la primera, la que sigue o ninguna", () => {
    expect(laQueSigue([0, 4], null)).toBe(0);
    expect(laQueSigue([0, 4], 2)).toBe(0);
    expect(laQueSigue([0, 4], 0)).toBe(4);
    expect(laQueSigue([0, 4], 4)).toBeNull();
  });

  it("cada nota con su función sobre el acorde de su compás", () => {
    const { notas } = riff();
    const de = (s: number, f: number) =>
      notas.find((n) => n.s == s && n.f == f)!;
    expect(de(6, 5).tipo).toBe(kind(45, AM)); // La sobre Am: reposo
    expect(de(6, 3).tipo).toBe(kind(43, G)); // Sol sobre G: reposo
    expect(de(6, 5).descripcion).toBe(
      "La, cuerda 6, traste 5, reposo, nota 1 del riff",
    );
  });

  it("los trastes justos, con uno de aire a cada lado y al menos cinco", () => {
    expect(riff()).toMatchObject({ primerTraste: 2, ultimoTraste: 8 });
    const corto = escenaDelRiff({
      notas: [nota(0, 1, 0, 0)],
      mapa: [],
      acorde: AM,
      candidata: null,
      acordeDe: () => AM,
      sonando: null,
      elegida: null,
      etiqueta: "traste",
      nombres: NOTAS_SOSTENIDOS,
    });
    expect(corto).toMatchObject({ primerTraste: 0, ultimoTraste: 4 });
    expect(corto.notas[0].etiqueta).toBe("0");
  });

  it("resalta la que suena y la elegida en la tablatura", () => {
    expect(
      riff({ sonando: RIFF[2] }).notas.filter((n) => n.activa),
    ).toHaveLength(1);
    const { notas } = riff({ elegida: 4 });
    // la quinta nota, en la misma posición que la primera
    expect(notas.find((n) => n.activa)).toMatchObject({ s: 6, f: 5, orden: 5 });
  });

  it("las silenciadas no van", () => {
    const { notas } = riff({ notas: [{ ...RIFF[0], mu: 1 }, RIFF[1]] });
    expect(notas.map((n) => n.f)).toEqual([3]);
  });
});
