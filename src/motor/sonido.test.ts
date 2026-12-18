import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { acorde, type Riff } from "@/core";

import {
  EJEMPLOS_DE_TECNICAS,
  SonidoDeLaApp,
  type DependenciasSonido,
  type NotaQueSuena,
} from "./sonido";

const Am = acorde("9:m");

const crear = (o: Partial<DependenciasSonido> = {}) => {
  const log: string[] = [];
  const bus = { li: "li", ci: "ci", cr: "cr", hv: "hv", b: "b" };
  const motor = {
    ctx: undefined as unknown,
    bus,
    acustica: false,
    iniciar() {
      log.push("iniciar");
      this.ctx = { currentTime: 10 };
    },
    tempo: (b: number) => log.push("tempo " + b),
    volumenes: () => log.push("volumenes"),
    cuerda: (m: number, t: number, d: number, v: number, to: string) =>
      log.push(`cuerda ${m} ${t.toFixed(3)} ${to}`),
    ligada: (l: unknown[], k: number, t: number) =>
      log.push(`ligada ${k} ${t.toFixed(3)}`),
    oscilador: () => log.push("oscilador"),
    colchon: () => log.push("colchon"),
    callar: () => log.push("callar"),
    tieneMuestras: () => true,
  };
  const pasos: Record<string, unknown>[] = [];
  const banda = {
    paso: (p: Record<string, unknown>) => pasos.push(p),
    rasguear: (tr: readonly number[], t: number, s: string) =>
      log.push(`rasguear ${tr.join(",")} ${s}`),
    golpeDeMano: (...a: unknown[]) => log.push("golpe " + a[0]),
    clic: (t: number, fuerte: boolean) =>
      log.push(`clic ${t} ${fuerte ? "fuerte" : "suave"}`),
    bus: (s: string) => ({ limpia: "ci", crunch: "cr", pesada: "hv" })[s],
  };
  const S = {
    mode: "preg",
    bpm: 90,
    vol: { l: 1, a: 1, b: 1, d: 1, c: 1 },
    snd: "auto" as const,
    int: 1,
    tec: { v: 1 },
    call: 0,
    riff: null as Riff | null,
    song: { g: "balada" as const, p: null, rf: null as Riff | null },
    clic: false,
  };
  const sonadas: (number | null)[] = [];
  const so = new SonidoDeLaApp({
    estado: () => S as never,
    motor: motor as never,
    banda: banda as never,
    reloj: { tempo: (b: number) => log.push("reloj " + b) },
    acorde: () => Am,
    trastes: () => [0, 0, 2, 2, 1, 0],
    trastesDelCompas: () => [-1, 0, 2, 2, 1, 0],
    seccion: () => ({ I: 2, f: 1 }),
    armarRiff: () => [],
    corriendo: () => false,
    alSonarSola: (e) => sonadas.push(e && e.m),
    alCallar: () => log.push("alCallar"),
    ...o,
  });
  return { so, log, S, motor, pasos, sonadas };
};

const nota = (b: number, d: number, m: number, t = ""): NotaQueSuena => ({
  b,
  d,
  m,
  n: { m },
  t,
  x: "",
});

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("el sonido", () => {
  it("al arrancar pone el tempo, los volúmenes y la nylon en la balada", () => {
    const { so, log, motor } = crear();
    so.iniciar();
    expect(log).toEqual(["iniciar", "tempo 90", "reloj 90", "volumenes"]);
    expect(motor.acustica).toBe(true);
    so.iniciar();
    expect(log.filter((l) => l == "volumenes")).toHaveLength(1);
  });

  it("sin audio todavía, el tempo espera", () => {
    const { so, log } = crear();
    so.sincronizar();
    so.volumenes();
    expect(log).toEqual([]);
  });

  it("toca una frase sola y avisa nota por nota", () => {
    const { so, log, sonadas } = crear();
    so.iniciar();
    so.tocarSola([nota(0, 2, 60), nota(2, 2, 62, "h"), nota(4, 4, 64)], 0.1);
    // la ligada (h) no se pulsa: sale de la anterior
    expect(log.filter((l) => l.startsWith("ligada"))).toEqual([
      "ligada 0 10.060",
      "ligada 2 10.460",
    ]);
    vi.advanceTimersByTime(1000);
    expect(sonadas).toEqual([60, 62, 64, null]);
  });

  it("callar corta lo programado", () => {
    const { so, log, sonadas } = crear();
    so.iniciar();
    so.tocarSola([nota(0, 2, 60), nota(4, 2, 62)], 0.1);
    so.callar();
    vi.advanceTimersByTime(2000);
    expect(sonadas).toEqual([]);
    expect(log.slice(-2)).toEqual(["callar", "alCallar"]);
  });

  it("cada técnica suena sin y después con ella", () => {
    const { so, sonadas } = crear();
    so.ejemploDeTecnica("h");
    vi.advanceTimersByTime(5000);
    const [sin, con] = EJEMPLOS_DE_TECNICAS.h;
    expect(sonadas).toEqual([
      ...sin.map((e) => e.m),
      null,
      ...con.map((e) => e.m),
      null,
    ]);
    expect(con[1].t).toBe("h");
  });

  it("la banda en cada paso: con el riff, la guitarra no toca el patrón", () => {
    const riff = {} as Riff;
    const { so, S, pasos, log } = crear({
      armarRiff: () => [
        { ...nota(0, 2, 52), rf: 1 },
        { ...nota(1, 1, 55), rf: 1, pm: 1 },
      ],
    });
    so.iniciar();
    so.paso(0, 1, 0.1);
    expect(pasos[0]).toMatchObject({
      i: 0,
      b: 0,
      mano: true,
      sonido: "limpia",
    });
    S.mode = "riff";
    S.riff = riff;
    so.paso(1, 1.1, 0.1);
    expect(pasos[1]).toMatchObject({ i: 1, mano: false });
    // la nota apagada con la palma suena corta en el bus de la guitarra
    expect(log.at(-1)).toBe("cuerda 55 1.100 ci");
  });

  it("en Libre con clic: en vez de la banda, un golpe por negra", () => {
    const { so, S, pasos, log } = crear();
    so.iniciar();
    S.mode = "libre";
    S.clic = true;
    for (let st = 0; st < 20; st++) so.paso(st, st, 0.1);
    expect(pasos).toHaveLength(0);
    expect(log.filter((l) => l.startsWith("clic"))).toEqual([
      "clic 0 fuerte",
      "clic 4 suave",
      "clic 8 suave",
      "clic 12 suave",
      "clic 16 fuerte",
    ]);
    // en los otros modos, el clic no cambia nada
    S.mode = "preg";
    so.paso(0, 30, 0.1);
    expect(pasos).toHaveLength(1);
  });

  it("en el solo, la sección marca la intensidad y el redoble", () => {
    const { so, S, pasos } = crear();
    so.iniciar();
    S.mode = "solo";
    so.paso(64 * 2 + 48, 1, 0.1);
    expect(pasos[0]).toMatchObject({ b: 3, intensidad: 2, redoble: true });
  });

  it("rasguea con la banda parada, y no mientras toca", () => {
    let corriendo = false;
    const { so, log } = crear({ corriendo: () => corriendo });
    so.rasguear(2);
    expect(log.at(-1)).toBe("rasguear -1,0,2,2,1,0 limpia");
    corriendo = true;
    so.rasguear(2);
    expect(log.filter((l) => l.startsWith("rasguear"))).toHaveLength(1);
  });

  it("un acorde de arriba suena con sus cuerdas una por una", () => {
    const { so, log } = crear();
    so.arpegio(Am, [-1, 0, 2, 2, 1, 0]);
    expect(
      log.filter((l) => l.startsWith("cuerda")).map((l) => +l.split(" ")[1]),
    ).toEqual([45, 52, 57, 60, 64]);
  });

  it("la tensión resuelve un semitono abajo", () => {
    const { so, log } = crear();
    so.iniciar();
    so.ejemploDeTipo(70, Am, true);
    expect(
      log.filter((l) => l.startsWith("cuerda")).map((l) => l.split(" ")[1]),
    ).toEqual(["70", "69"]);
    expect(log).toContain("colchon");
  });

  it("una púa de una toma: muda, con la palma o ligada", () => {
    const { so, log } = crear();
    so.iniciar();
    const W = (b: number) => b;
    so.punteo([{ ...nota(0, 4, 60), mu: true }], 1, 0.2, W);
    so.punteo([{ ...nota(0, 4, 62), pm: true }], 2, 0.2, W);
    so.punteo([nota(0, 4, 64), nota(4, 4, 65, "h")], 3, 0.2, W);
    so.punteo([], 4, 0.2, W);
    expect(log.filter((l) => /^(cuerda|ligada)/.test(l))).toEqual([
      "cuerda 60 1.000 li",
      "cuerda 62 2.000 li",
      "ligada 0 3.000",
    ]);
  });

  it("la banda de una toma toca la canción con que se grabó", () => {
    const { so, pasos, S } = crear();
    S.mode = "libre";
    S.clic = true;
    so.pasoDeToma({
      k: 21,
      t: 5,
      sp: 0.2,
      cancion: { g: "blues", p: null },
      acorde: Am,
      trastes: [0, 1, 2, 2, 0, -1],
    });
    // aunque el estado tenga el clic, la toma va con la banda
    expect(pasos).toHaveLength(1);
    expect(pasos[0]).toMatchObject({
      i: 5,
      b: 1,
      t: 5,
      trastes: [0, 1, 2, 2, 0, -1],
      mano: true,
    });
    expect((pasos[0].genero as { n: string }).n).toMatch(/blues/i);
  });
});
