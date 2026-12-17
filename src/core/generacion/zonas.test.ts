import { describe, expect, it } from "vitest";

import { ESCENARIOS } from "../../../scripts/escenarios-generacion";
import { crearAzar } from "../azar";
import { Generador } from "./generador";
import { ZONAS, textoDeZonas, zonasElegidas } from "./mastil";

describe("zonas elegidas", () => {
  it("lee una, varias o todo", () => {
    expect(zonasElegidas("todo")).toBeNull();
    expect(zonasElegidas("3")).toEqual([3]);
    expect(zonasElegidas("4,3,4")).toEqual([3, 4]);
    expect(zonasElegidas("9,x")).toBeNull();
    expect(textoDeZonas([4, 3])).toBe("3,4");
    expect(textoDeZonas([])).toBe("todo");
  });

  // con varias zonas, las frases se reparten entre ellas y no salen de ahí
  for (const zona of ["3,4", "1,5"])
    it(`las frases se mueven entre ${zona}`, () => {
      const elegidas = zonasElegidas(zona)!;
      const lo = ZONAS[elegidas[0]][0] - 3;
      const hi = ZONAS[elegidas[elegidas.length - 1]][1] + 3;
      const usadas = new Set<number>();
      for (const e of ESCENARIOS.slice(0, 12)) {
        const estado = {
          ...structuredClone(e.estado),
          zona,
          ran: "todo" as const,
        };
        const g = new Generador(estado, crearAzar(e.semilla));
        g.actualizar();
        for (let k = 0; k < 6; k++) {
          const call = g.nuevaBase();
          const ans = g.nuevaRespuesta();
          usadas.add(g.zz);
          expect(elegidas).toContain(g.zz);
          for (const n of [...call, ...ans]) {
            expect(n.n.f).toBeGreaterThanOrEqual(lo);
            expect(n.n.f).toBeLessThanOrEqual(hi);
          }
        }
      }
      expect([...usadas].sort()).toEqual(elegidas);
    });

  it("el solo con varias zonas usa desde la más grave a la más aguda", () => {
    const e = ESCENARIOS[0];
    const estado = {
      ...structuredClone(e.estado),
      zona: "3,4",
      ran: "todo" as const,
    };
    const g = new Generador(estado, crearAzar(e.semilla));
    g.actualizar();
    const solo = g.componerSolo();
    const trastes = solo
      .flatMap((x) => [...x.call, ...x.ans])
      .map((n) => n.n.f);
    expect(Math.min(...trastes)).toBeGreaterThanOrEqual(ZONAS[3][0] - 3);
    expect(Math.max(...trastes)).toBeLessThanOrEqual(ZONAS[4][1] + 3);
  });

  // con zonas salteadas, el solo no pisa las del medio que no se eligieron
  // (la nota final del cierre, como con una sola zona, puede pasarse un poco
  // por afuera, pero nunca cae en un hueco)
  for (const zona of ["0,2,6", "1,4", "0,3,4"])
    it(`el solo con ${zona} no pisa las zonas del medio`, () => {
      const elegidas = zonasElegidas(zona)!;
      const lo = ZONAS[elegidas[0]][0];
      const hi = ZONAS[elegidas[elegidas.length - 1]][1];
      const dentro = (f: number) =>
        f < lo ||
        f > hi ||
        elegidas.some((z) => f >= ZONAS[z][0] && f <= ZONAS[z][1]);
      for (const e of ESCENARIOS.slice(0, 12)) {
        const estado = {
          ...structuredClone(e.estado),
          zona,
          ran: "todo" as const,
        };
        const g = new Generador(estado, crearAzar(e.semilla));
        g.actualizar();
        const solo = g.componerSolo();
        for (const n of solo.flatMap((x) => [...x.call, ...x.ans]))
          expect(dentro(n.n.f), `traste ${n.n.f}`).toBe(true);
        // arranca en la zona más grave y el clímax llega a la más aguda
        const arranque = solo.find((x) => x.sec == 0)!;
        expect(
          Math.max(...arranque.call.map((n) => n.n.f)),
        ).toBeLessThanOrEqual(ZONAS[elegidas[0]][1]);
      }
    });
});
