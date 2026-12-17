import { describe, expect, it } from "vitest";

import { GENEROS, acorde } from "@/core";

import { AL_AIRE, Banda, intensidadDe, type PasoBanda } from "./banda";

/** Un motor falso que anota qué se pidió tocar. */
function motor(kit = true) {
  const log: [string, ...unknown[]][] = [];
  const bus = Object.fromEntries(
    ["out", "b", "d", "li", "wi", "ci", "cr", "hv"].map((n) => [n, { n }]),
  );
  const anota =
    (k: string) =>
    (...a: unknown[]) => {
      log.push([k, ...a]);
    };
  const m = {
    bus,
    cuerda: anota("cuerda"),
    oscilador: anota("oscilador"),
    ruido: anota("ruido"),
    colchon: anota("colchon"),
    bajo: anota("bajo"),
    golpe: (...a: unknown[]) => {
      log.push(["golpe", ...a]);
      return kit;
    },
  };
  return { banda: new Banda(m as never, () => 0.5), log, bus };
}

const AM = acorde("9:m");
const FORMA_AM = [-1, 0, 2, 2, 1, 0];
const paso = (o: Partial<PasoBanda>): PasoBanda => ({
  i: 0,
  b: 0,
  t: 1,
  sp: 0.125,
  acorde: AM,
  trastes: FORMA_AM,
  genero: GENEROS.rock,
  patron: "R...............",
  intensidad: 1,
  redoble: false,
  mano: true,
  sonido: "limpia",
  ...o,
});
const piezas = (log: [string, ...unknown[]][]) =>
  log.filter((x) => x[0] == "golpe").map((x) => x[1]);

describe("banda", () => {
  it("la intensidad: la sección del solo manda; 'crece' sube cada dos vueltas", () => {
    expect(intensidadDe(1, 5, { I: 2 })).toBe(2);
    expect([0, 1, 2, 3, 4, 5, 6].map((R) => intensidadDe(3, R))).toEqual([
      0, 0, 1, 1, 2, 2, 0,
    ]);
    expect(intensidadDe(2, 9)).toBe(2);
  });

  it("un rasgueo baja por las cuerdas que suenan, en el bus del sonido", () => {
    const { banda, log, bus } = motor();
    banda.golpeDeMano(
      "R...............",
      0,
      1,
      0.125,
      FORMA_AM,
      AM,
      GENEROS.rock,
      "crunch",
    );
    const c = log.filter((x) => x[0] == "cuerda");
    expect(c.map((x) => x[1])).toEqual([45, 52, 57, 60, 64]);
    expect(c.every((x) => x[5] == bus.cr)).toBe(true);
    // dura hasta el próximo golpe (acá, el final del compás)
    expect(c[0][3]).toBeCloseTo(16 * 0.125 * 0.98);
  });

  it("con la banda suave no hay bajo ni batería", () => {
    const { banda, log } = motor();
    for (let i = 0; i < 16; i++) banda.paso(paso({ i, intensidad: 0 }));
    expect(log.some((x) => x[0] == "bajo" || x[0] == "golpe")).toBe(false);
    expect(log.filter((x) => x[0] == "colchon")).toHaveLength(1);
  });

  it("con todo, platillo al empezar la vuelta y redoble en el último compás", () => {
    const { banda, log } = motor();
    for (let b = 0; b < 4; b++)
      for (let i = 0; i < 16; i++) banda.paso(paso({ i, b, intensidad: 2 }));
    const p = piezas(log);
    expect(p.filter((x) => x == "crash")).toHaveLength(1);
    expect(p).toContain("tomAgudo");
    expect(p).toContain("tomGrave");
  });

  it("si la batería grabada no cargó, suena la sintetizada", () => {
    const { banda, log } = motor(false);
    banda.paso(paso({ i: 0 }));
    expect(piezas(log)).toContain("bombo");
    expect(
      log.some((x) => x[0] == "oscilador" && x[1] == "sine" && x[2] == 135),
    ).toBe(true);
  });

  it("si suena un riff, la guitarra de acompañamiento no toca el patrón", () => {
    const { banda, log } = motor();
    banda.paso(paso({ mano: false, intensidad: 0 }));
    expect(log.some((x) => x[0] == "cuerda")).toBe(false);
  });

  it("acorde final, rasgueo suelto y cuenta", () => {
    const { banda, log, bus } = motor();
    banda.final(3, AM, FORMA_AM);
    expect(log.filter((x) => x[0] == "cuerda")).toHaveLength(5);
    expect(piezas(log)).toEqual(["crash"]);

    log.length = 0;
    banda.rasguear(FORMA_AM, 1, "pesada");
    const c = log.filter((x) => x[0] == "cuerda");
    expect(c.map((x) => x[1])).toEqual(
      [1, 2, 3, 4, 5].map((x) => AL_AIRE[x] + FORMA_AM[x]),
    );
    // la pesada suena con crunch al rasguear suelto
    expect(c[0][5]).toBe(bus.cr);

    log.length = 0;
    banda.cuenta(4, 0);
    banda.cuenta(3, 0.5);
    expect(log.map((x) => x[2])).toEqual([1500, 1100]);
  });
});
