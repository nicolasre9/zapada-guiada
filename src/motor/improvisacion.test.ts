import { describe, expect, it } from "vitest";

import { ESCENARIOS } from "../../scripts/escenarios-generacion";
import { Generador, acorde, crearAzar, kind } from "@/core";

import { Improvisador } from "./improvisacion";

const e = ESCENARIOS[1];
const preparar = (semilla = 7) => {
  const g = new Generador(structuredClone(e.estado), crearAzar(semilla));
  g.actualizar();
  const c = acorde(e.estado.song.c[0]);
  return {
    g,
    c,
    mapa: g.notasSobre(c),
    IM: new Improvisador(crearAzar(semilla)),
  };
};
const TODAS = { h: 1, p: 1, s: 1, v: 1 };

describe("la improvisación de la página", () => {
  it("toca solo en corcheas, sin pisarse, con notas del mapa", () => {
    const { c, mapa, IM } = preparar();
    let libre = 0;
    let tocadas = 0;
    for (let st = 0; st < 2000; st++) {
      const l = IM.paso(st, c, mapa, TODAS);
      if (!l) continue;
      expect(st % 2).toBe(0);
      expect(st).toBeGreaterThanOrEqual(libre);
      for (const n of l) expect(mapa).toContain(n.n);
      libre = st + l.reduce((a, n) => a + n.d, 0);
      tocadas++;
    }
    expect(tocadas).toBeGreaterThan(50);
  });

  it("cierra las ideas en notas largas, casi siempre en reposo", () => {
    const { c, mapa, IM } = preparar(3);
    const largas: string[] = [];
    for (let st = 0; st < 4000; st++) {
      const l = IM.paso(st, c, mapa, TODAS);
      if (l && l[0].d >= 8) largas.push(kind(l[0].m, c));
    }
    const reposos = largas.filter((k) => k == "r").length;
    expect(largas.length).toBeGreaterThan(10);
    expect(reposos / largas.length).toBeGreaterThan(0.6);
  });

  it("solo usa las técnicas permitidas", () => {
    const { c, mapa, IM } = preparar(5);
    const ninguna = { h: 0, p: 0, s: 0, v: 0 };
    for (let st = 0; st < 2000; st++) {
      const l = IM.paso(st, c, mapa, ninguna);
      if (!l) continue;
      expect(l).toHaveLength(1);
      expect(l[0].x).toBe("");
    }
    // con todas, aparecen ligados
    const otro = preparar(5);
    const llegadas = new Set<string>();
    for (let st = 0; st < 4000; st++)
      for (const n of otro.IM.paso(st, otro.c, otro.mapa, TODAS) ?? [])
        llegadas.add(n.t);
    expect(llegadas.has("h") || llegadas.has("p") || llegadas.has("s")).toBe(
      true,
    );
  });

  it("despertar lo hace tocar enseguida", () => {
    const { c, mapa, IM } = preparar(11);
    let st = 0;
    while (!IM.paso(st, c, mapa, TODAS)) st += 2;
    IM.despertar();
    let k = 0;
    while (!IM.paso(st + 2 + k, c, mapa, TODAS)) k += 2;
    expect(k).toBeLessThan(20);
  });
});
