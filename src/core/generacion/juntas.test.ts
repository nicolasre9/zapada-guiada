import { describe, expect, it } from "vitest";

import { ESCENARIOS } from "../../../scripts/escenarios-generacion";
import { crearAzar } from "../azar";
import { kind } from "../teoria/acordes";
import { dificultad, nivelDelMapa } from "./dificultad";
import { Generador } from "./generador";
import { NotasJuntas, unaPorCuerda } from "./juntas";
import type { Evento } from "./tipos";

const crear = (nivel: number, k = 0, d = 1, zona = "todo") => {
  const e = structuredClone(ESCENARIOS[k]);
  const est = {
    ...e.estado,
    mode: "preg",
    ran: "todo" as const,
    zona,
    df: dificultad(nivel),
    lvl: nivelDelMapa(nivel),
    tec: { h: 1, p: 1, s: 1, b: 1, v: 1, d },
  };
  const g = new Generador(est, crearAzar(e.semilla));
  g.actualizar();
  return { est, g, J: new NotasJuntas(g, crearAzar(7 + k)) };
};

const generar = (nivel: number, d: number, zona: string) =>
  Array.from({ length: 10 }, (_, k) => {
    const { g, J } = crear(nivel, k, d, zona);
    return Array.from({ length: 20 }, () => {
      const l = J.marcar(g.nuevaBase());
      return { g, l: J.resolver(l, 0) };
    });
  }).flat();

type Muestra = ReturnType<typeof generar>;
const hechas = new Map<string, Muestra>();
/** Frases ya resueltas de varias canciones en un nivel (se generan una vez). */
const muestra = (nivel: number, d = 1, zona = "todo"): Muestra => {
  const k = [nivel, d, zona].join();
  if (!hechas.has(k)) hechas.set(k, generar(nivel, d, zona));
  return hechas.get(k)!;
};

const conJuntas = (l: Evento[]) => l.filter((e) => e.j);

describe("dobles y triples cuerdas", () => {
  it("no aparecen antes del nivel 5 ni con el interruptor apagado", () => {
    for (const x of [...muestra(4), ...muestra(9, 0)])
      expect(conJuntas(x.l)).toHaveLength(0);
  });

  it.each([5, 7, 10])(
    "no abundan en el nivel %i: más o menos una de cada cuatro frases, una por frase",
    (nivel) => {
      const M = muestra(nivel);
      const n = M.filter((x) => conJuntas(x.l).length).length / M.length;
      expect(n, `nivel ${nivel}`).toBeGreaterThan(1 / 6);
      expect(n, `nivel ${nivel}`).toBeLessThan(0.4);
      for (const x of M) expect(conJuntas(x.l).length).toBeLessThan(2);
    },
  );

  it("de a tres, recién desde el nivel 7", () => {
    const tres = (n: number) =>
      muestra(n).some((x) => x.l.some((e) => e.j?.length == 2));
    expect(tres(5)).toBe(false);
    expect(tres(7)).toBe(true);
  });

  it("se pueden tocar y suenan bien: en otras cuerdas, sin tensiones y a mano", () => {
    for (const { g, l } of [...muestra(7), ...muestra(10)])
      l.forEach((e, k) => {
        if (!e.j) return;
        const c = g.acordeEn(e.b >> 4);
        const todas = [e.n, ...e.j];
        const f = todas.map((n) => n.f).filter(Boolean);
        expect(new Set(todas.map((n) => n.s)).size).toBe(todas.length);
        expect(Math.max(...f, 0) - Math.min(...f, 99)).toBeLessThanOrEqual(3);
        // lo que queda sonando (en un bend, la nota de llegada)
        for (const n of unaPorCuerda(e)) expect(kind(n.m, c)).not.toBe("t");
        for (const n of e.j) {
          expect(g.vale(n.m, c)).toBe(true);
          if (e.x != "b") expect(n.m).toBeLessThan(e.n.m);
        }
        // nunca en medio de un ligado
        expect(e.t || l[k + 1]?.t || "").toBe("");
      });
  });

  it("bends con otra cuerda: desde el nivel 7; con las dos estiradas, desde el 9", () => {
    const bends = (n: number) =>
      muestra(n).flatMap((x) => conJuntas(x.l).filter((e) => e.x == "b"));
    expect(bends(5)).toHaveLength(0);
    const siete = bends(7);
    expect(siete.length).toBeGreaterThan(0);
    for (const e of siete) expect(e.j![0].b).toBeUndefined();
    const nueve = [...bends(9), ...bends(10)];
    expect(nueve.some((e) => e.j![0].b)).toBe(true);
    for (const e of [...siete, ...nueve]) {
      const [o] = e.j!;
      if (o.b) {
        // las dos suben lo mismo, en cuerdas vecinas sin entorchar
        expect(o.b - o.m).toBe(e.m - e.n.m);
        expect([o.s, o.s < 4]).toEqual([e.n.s + 1, true]);
      } else {
        // quieta, en la cuerda de arriba: al unísono o a una tercera o cuarta
        expect(o.s).toBe(e.n.s - 1);
        expect([0, 3, 4, 5]).toContain(o.m - e.m);
      }
    }
  });

  it("sin la técnica Bend, un bend no lleva otra cuerda", () => {
    const { est, g, J } = crear(9);
    est.tec.b = 0;
    const l = [{ ...g.nuevaBase()[0], b: 0, d: 8, t: "", x: "b", jn: 1 }];
    expect(J.resolver(l as Evento[], 0)[0].j).toBeUndefined();
  });

  it("con una zona elegida no se sale de sus trastes", () => {
    let hay = 0;
    for (const { l } of muestra(10, 1, "2"))
      for (const e of conJuntas(l)) {
        hay++;
        const f = [e.n, ...e.P].map((n) => n.f);
        for (const n of e.j!) {
          expect(n.f).toBeGreaterThanOrEqual(Math.min(...f));
          expect(n.f).toBeLessThanOrEqual(Math.max(...f));
        }
      }
    expect(hay).toBeGreaterThan(0);
  });

  it("no cambia las notas de la melodía y da siempre lo mismo", () => {
    const { g, J } = crear(9);
    for (let i = 0; i < 40; i++) {
      const base = g.nuevaBase();
      const l = J.marcar(base);
      const r = J.resolver(l, 0);
      expect(r.map((e) => e.n)).toEqual(base.map((e) => e.n));
      expect(J.resolver(r, 0)).toEqual(r);
    }
  });

  it("al improvisar, solo en notas largas y pocas veces", () => {
    const { g, J } = crear(9);
    const c = g.acordeEn(0);
    const notas = g.notasSobre(c).filter((n) => n.s < 5);
    const veces = (d: number) => {
      let n = 0;
      for (let i = 0; i < 1000; i++)
        if (J.alImprovisar(notas[i % notas.length], d, c).length) n++;
      return n;
    };
    expect(veces(2)).toBe(0);
    expect(veces(4)).toBeLessThan(80);
    expect(veces(10)).toBeGreaterThan(40);
    expect(veces(10)).toBeLessThan(300);
  });
});
