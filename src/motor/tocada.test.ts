import { describe, expect, it } from "vitest";

import { ESCENARIOS } from "../../scripts/escenarios-generacion";
import {
  CIFRADO_SOSTENIDOS,
  Generador,
  NOTAS_SOSTENIDOS as NOM,
  SECCIONES_SOLO,
  acorde,
  crearAzar,
  md,
  nombreAcorde,
} from "@/core";

import { Improvisador } from "./improvisacion";
import { Rondas } from "./rondas";
import {
  Tocada,
  avisosDelPaso,
  duracionDelSolo,
  parteDe,
  type AcordeConNombre,
  type DatosDelPaso,
  type Dependencias,
  type EstadoTocada,
} from "./tocada";

const crear = (
  o: Partial<Omit<EstadoTocada, "tec">> = {},
  extra: Partial<Dependencias> = {},
) => {
  const e = ESCENARIOS[4];
  const S = {
    ...structuredClone(e.estado),
    bpm: 100,
    dif: 4,
    up: 0,
    demo: 0,
    who: "turno",
    ...o,
  };
  const az = crearAzar(e.semilla);
  const g = new Generador(S, az);
  g.actualizar();
  const rondas = new Rondas(
    g,
    az,
    () => S as never,
    () => {},
  );
  const ch = (b: number): AcordeConNombre => {
    const c = acorde(S.song.c[md(g.bo + b, S.song.c.length)]);
    return { ...c, n: nombreAcorde(c, CIFRADO_SOSTENIDOS) };
  };
  const sonidos: string[] = [];
  const T = new Tocada({
    estado: () => S,
    g,
    rondas,
    improvisador: new Improvisador(az),
    acorde: ch,
    mapa: g.notasSobre,
    swing: (b) => b,
    ligar: (l, k) => sonidos.push("nota " + l[k].m),
    banda: (st) => sonidos.push("banda " + st),
    final: () => sonidos.push("final"),
    ...extra,
  });
  return { S, g, rondas, T, ch, sonidos };
};

describe("la tocada", () => {
  it("cada semicorchea suena la banda y queda anotada para mostrar", () => {
    const { T, sonidos } = crear({ mode: "base" });
    T.empezar();
    T.cuenta(4, 0);
    for (let k = 0; k < 16; k++) T.programar(1 + k * 0.15);
    expect(sonidos.filter((s) => s.startsWith("banda"))).toHaveLength(16);
    const sonado = [...T.sonado(1.2)];
    expect(sonado.map((x) => x.tipo)).toEqual(["cuenta", "paso", "paso"]);
    expect(T.cola).toHaveLength(14);
    T.parar();
    T.programar(5);
    expect(sonidos).toHaveLength(16);
  });

  it("en Frases suena la pregunta y, si la página responde, la respuesta", () => {
    for (const demo of [0, 1]) {
      const { T, rondas, sonidos } = crear({ mode: "preg", demo });
      T.empezar();
      for (let k = 0; k < 64; k++) T.programar(k * 0.15);
      const v = rondas.vueltas[0];
      const notas = sonidos.filter((s) => s.startsWith("nota")).length;
      // las ligadas suenan con la nota anterior
      const pregunta = v.call!.filter((e) => !e.t).length;
      const respuesta = v.ans!.filter((e) => !e.t).length;
      expect(notas).toBe(demo ? pregunta + respuesta : pregunta);
    }
  });

  it("el solo termina con el acorde final", () => {
    const { T, sonidos } = crear({ mode: "solo", len: 0, who: "ej" });
    T.empezar();
    const total = duracionDelSolo(0);
    for (let k = 0; k <= total; k++) T.programar(k * 0.15);
    expect(sonidos.at(-1)).toBe("final");
    expect(T.fin).toBeCloseTo(total * 0.15 + 5.5);
    expect(T.cola.at(-1)!.tipo).toBe("fin");
  });

  it("al sonar cada semicorchea sabe dónde está y qué nota de la página suena", () => {
    const { T, rondas } = crear({ mode: "preg" });
    T.empezar();
    for (let k = 0; k < 20; k++) T.programar(k * 0.15);
    const x = T.alSonar(0);
    expect(x).toMatchObject({
      R: 0,
      o: 0,
      nuevaVuelta: true,
      nuevoCompas: true,
    });
    const v = rondas.vueltas[0];
    const primera = v.call!.find((e) => e.b <= 0.5 && 0.5 < e.b + e.d) ?? null;
    expect(T.sonando).toBe(primera);
    expect(T.alSonar(17)).toMatchObject({
      b: 1,
      i: 1,
      nuevaVuelta: false,
      nuevoCompas: true,
    });
    expect(T.actual).toEqual({ b: 1, R: 0, i: 1 });
  });

  it("dónde cae una nota tuya y cuánto avanzó la vuelta", () => {
    const { T } = crear();
    T.marca = { tipo: "paso", t: 10, s: 64 + 20, sp: 0.15 };
    expect(T.progreso(10.075)).toBeCloseTo(20.5);
    expect(T.progreso(11)).toBe(21);
    expect(T.dondeCae(10.075, false)).toBeCloseTo(20.5);
    expect(T.dondeCae(10.075, true)).toBeCloseTo(20.5 - 0.6);
    // desde que arrancó la banda, no desde la vuelta
    expect(T.semicorcheaDe(10.075, false)).toBeCloseTo(84.5);
    expect(T.semicorcheaDe(10.075, true)).toBeCloseTo(84.5 - 0.6);
    T.marca = null;
    expect(T.semicorcheaDe(10, false)).toBeNull();
  });

  it("en la cuenta de entrada, las semicorcheas van de -16 a 0", () => {
    const { T } = crear();
    T.empezar();
    const sp = 15 / T["d"].estado().bpm;
    // antes del primer golpe, todo va al principio de la cuenta
    expect(T.semicorcheaDe(5, false)).toBe(-16);
    T.cuenta(4, 10);
    expect(T.semicorcheaDe(9, false)).toBe(-16);
    expect(T.semicorcheaDe(10, false)).toBeCloseTo(-16);
    T.cuenta(3, 10 + 4 * sp);
    expect(T.semicorcheaDe(10 + 6 * sp, false)).toBeCloseTo(-10);
    expect(T.semicorcheaDe(10 + 17 * sp, false)).toBe(0);
    T.parar();
    expect(T.semicorcheaDe(10, false)).toBeNull();
  });

  it("en Libre anota cada nota que improvisa la página, en su semicorchea", () => {
    const anotadas: { st: number; m: number; t: string }[] = [];
    const { T } = crear(
      { mode: "libre" },
      { anotar: (st, e) => anotadas.push({ st, m: e.m, t: e.t }) },
    );
    T.improvisa = true;
    T.empezar();
    for (let k = 0; k < 128; k++) T.programar(k * 0.15);
    const enCola = T.cola.filter((x) => x.tipo == "nota");
    expect(anotadas.length).toBeGreaterThan(4);
    expect(anotadas).toHaveLength(enCola.length);
    // con la cola ordenada por hora, la semicorchea de cada una da su hora
    const porHora = [...anotadas].sort((a, b) => a.st - b.st);
    porHora.forEach((a, k) => {
      expect(enCola[k].t).toBeCloseTo(a.st * 0.15);
      expect(enCola[k]).toMatchObject({ m: a.m, k: a.t });
    });
  });

  it("qué se ve: la pregunta siempre, la respuesta según el modo", () => {
    const v = { bo: 0, call: [{ b: 0 }], ans: [{ b: 32 }] } as never;
    const S = (o: Partial<EstadoTocada>) =>
      ({
        mode: "preg",
        bpm: 100,
        len: 0,
        tec: { h: 1, p: 1, s: 1, v: 1 },
        ...o,
      }) as EstadoTocada;
    expect(parteDe(S({}), v, 40)).toEqual([]);
    expect(parteDe(S({ demo: 1 }), v, 40)).toHaveLength(1);
    expect(parteDe(S({ mode: "solo", who: "yo" }), v, 0)).toEqual([]);
    expect(parteDe(S({ mode: "libre" }), v, 0)).toEqual([]);
  });
});

describe("los avisos de cada paso", () => {
  const { S, rondas, ch } = crear({ mode: "preg" });
  rondas.preparar(0);
  rondas.preparar(1);
  const datos = (o: Partial<DatosDelPaso>): DatosDelPaso => ({
    estado: S,
    R: 1,
    o: 0,
    nuevaVuelta: true,
    vuelta: rondas.vueltas[1],
    anterior: rondas.vueltas[0],
    siguiente: undefined,
    practicando: false,
    grabadas: [],
    secciones: SECCIONES_SOLO,
    tonica: "La",
    acorde: ch,
    acordeAnterior: ch,
    nombres: NOM,
    ...o,
  });

  it("en Frases: escuchá la pregunta y después tu consigna", () => {
    expect(avisosDelPaso(datos({}))[0]).toEqual({
      titulo: "Escuchá la pregunta",
      texto: "Fijate en el ritmo y en qué nota termina.",
    });
    const a = avisosDelPaso(datos({ o: 32, nuevaVuelta: false }));
    expect(a).toHaveLength(1);
    expect(a[0].titulo).toBe("Te toca: cambiale el final");
  });

  it("y te dice cómo te fue en la vuelta anterior", () => {
    const call = rondas.vueltas[0].call!.map((e) => ({
      o: 40,
      m: e.m + 12,
      k: "r",
    }));
    const a = avisosDelPaso(datos({ grabadas: call }));
    expect(a[0].texto).toBe(`Te salieron las ${call.length} notas, en orden.`);
    const una = avisosDelPaso(datos({ grabadas: [{ o: 40, m: 69, k: "r" }] }));
    expect(una[0].texto).toMatch(/^Terminaste en La sobre /);
  });

  it("en Solo: la sección, el turno, lo que viene y el último compás", () => {
    const v = { bo: 0, sec: 0, j: 0 };
    const solo = { ...S, mode: "solo" as const };
    const ini = avisosDelPaso(datos({ estado: solo, vuelta: v }));
    expect(ini).toEqual([
      { titulo: "Arranque: escuchá una idea", texto: SECCIONES_SOLO[0].t[0] },
    ]);
    expect(
      avisosDelPaso(
        datos({ estado: solo, vuelta: v, o: 32, nuevaVuelta: false }),
      )[0].titulo,
    ).toBe("Arranque: te toca");
    const sigue = avisosDelPaso(
      datos({
        estado: solo,
        vuelta: v,
        o: 48,
        nuevaVuelta: false,
        siguiente: { bo: 4, sec: 1 },
      }),
    );
    expect(sigue[0].titulo).toBe("En un compás: Desarrollo");
    const ultimo = avisosDelPaso(
      datos({
        estado: solo,
        vuelta: v,
        o: 48,
        nuevaVuelta: false,
        siguiente: null,
      }),
    );
    expect(ultimo[0]).toEqual({
      titulo: "Último compás",
      texto: "Buscá La y dejala sonar hasta el acorde final.",
    });
  });

  it("en Libre, la consigna nueva", () => {
    const con = ["Una nota por compás", "Elegí...", 0] as const;
    const a = avisosDelPaso(
      datos({
        estado: { ...S, mode: "libre" },
        vuelta: { bo: 0, con },
        anterior: { bo: 0 },
      }),
    );
    expect(a).toEqual([{ titulo: con[0], texto: con[1] }]);
    expect(
      avisosDelPaso(
        datos({
          estado: { ...S, mode: "libre" },
          vuelta: { bo: 0, con },
          anterior: { bo: 0, con },
        }),
      ),
    ).toEqual([]);
  });
});
