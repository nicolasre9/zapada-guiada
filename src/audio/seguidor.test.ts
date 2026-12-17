import { describe, expect, it } from "vitest";

import { SeguidorDeNotas, type EventoDeNota } from "./seguidor";

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const DT = 0.015;
const NIVEL = 0.1;
const UMBRAL = 0.01;

/** Un seguidor y un reloj: `tocar` le pasa medidas cada 15 ms. */
function armar() {
  const ev: EventoDeNota[] = [];
  const s = new SeguidorDeNotas((e) => ev.push(e));
  let t = 0;
  const tocar = (
    altura: (k: number) => number,
    cuantas: number,
    { nivel = NIVEL, golpe = false, conf = 0.95 } = {},
  ) => {
    for (let k = 0; k < cuantas; k++) {
      const m = altura(k);
      const ahora = golpe && k == 0 ? nivel * 4 : nivel;
      s.paso(m ? hz(m) : 0, conf, nivel, t, UMBRAL, ahora);
      t += DT;
    }
  };
  const callar = (cuantas: number) => tocar(() => 0, cuantas, { nivel: 0 });
  return { s, ev, tocar, callar };
}

describe("seguidor de notas", () => {
  it("una nota firme se avisa una vez", () => {
    const { ev, tocar, s } = armar();
    tocar(() => 64, 20, { golpe: true });
    expect(ev).toEqual([{ k: "nota", m: 64, leg: false }]);
    expect(s.sonando?.m).toBe(64);
  });

  it("no hace caso a las medidas con poca confianza", () => {
    const { ev, tocar } = armar();
    tocar(() => 64, 20, { conf: 0.5 });
    expect(ev).toEqual([]);
  });

  it("después de un silencio, la misma nota vuelve a empezar", () => {
    const { ev, tocar, callar, s } = armar();
    tocar(() => 64, 20, { golpe: true });
    callar(10);
    expect(s.sonando).toBeNull();
    tocar(() => 64, 20, { golpe: true });
    expect(ev.filter((e) => e.k == "nota")).toHaveLength(2);
  });

  it("otra púa sobre la misma nota es una nota nueva", () => {
    const { ev, tocar } = armar();
    tocar(() => 64, 30, { golpe: true });
    tocar(() => 64, 20, { golpe: true });
    expect(ev).toEqual([
      { k: "nota", m: 64, leg: false },
      { k: "nota", m: 64, leg: false },
    ]);
  });

  it("cambiar de nota sin púa es un ligado", () => {
    const { ev, tocar } = armar();
    tocar(() => 64, 30, { golpe: true });
    tocar(() => 66, 20);
    expect(ev.at(-1)).toEqual({ k: "nota", m: 66, leg: true });
  });

  it("subir de a poco hasta otra nota es un bend", () => {
    const { ev, tocar } = armar();
    tocar(() => 64, 30, { golpe: true });
    tocar((k) => 64 + k * 0.04, 50);
    tocar(() => 66, 20);
    expect(ev).toEqual([
      { k: "nota", m: 64, leg: false },
      { k: "bend", m: 66, de: 64 },
    ]);
  });

  it("una oscilación pareja alrededor de la nota es vibrato", () => {
    const { ev, tocar } = armar();
    tocar(() => 64, 20, { golpe: true });
    tocar((k) => 64 + 0.15 * Math.sin(2 * Math.PI * 5 * k * DT), 60);
    expect(ev).toEqual([
      { k: "nota", m: 64, leg: false },
      { k: "vibrato", m: 64 },
    ]);
  });
});
