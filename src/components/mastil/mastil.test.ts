import { describe, expect, it } from "vitest";

import { TODAS_LAS_NOTAS } from "@/core";

import {
  recorrido,
  resoluciones,
  sugeridas,
  type NotaVisible,
} from "./enlaces";
import {
  VARIANTES,
  anchoMinimo,
  controlDeArco,
  enCurva,
  masCercana,
  necesitaCanal,
  posicionDeNota,
  proyectar,
  trastesALaVista,
  uDeTraste,
  type Vista,
} from "./geometria";

const vista = (profundidad: number, zurdo = false): Vista => ({
  ancho: 1000,
  alto: 400,
  primerTraste: 0,
  ultimoTraste: 12,
  profundidad,
  zurdo,
});

describe("geometría", () => {
  it("qué trastes se ven al deslizar", () => {
    const V = vista(0);
    expect(trastesALaVista(V, 0, 1000)).toEqual([0, 12]);
    const [a, b] = trastesALaVista(V, 300, 350)!;
    expect(b - a).toBeGreaterThan(2);
    for (let f = 0; f <= 12; f++) {
      const { x } = posicionDeNota({ s: 6, f }, V);
      expect(f >= a && f <= b).toBe(x >= 320 && x <= 630);
    }
    expect(trastesALaVista(V, 5000, 300)).toBeNull();
  });

  it("lo lejano se achica y queda más arriba", () => {
    for (const v of Object.values(VARIANTES)) {
      const V = vista(v.profundidad);
      const cerca = posicionDeNota({ s: 6, f: 5 }, V);
      const lejos = posicionDeNota({ s: 1, f: 5 }, V);
      expect(lejos.y).toBeLessThan(cerca.y);
      expect(lejos.escala).toBeLessThanOrEqual(cerca.escala);
      expect(cerca.escala).toBe(1);
    }
  });

  it("con más profundidad, las cuerdas lejanas se juntan", () => {
    const sep = (k: number) => {
      const V = vista(k);
      return (
        posicionDeNota({ s: 2, f: 5 }, V).y -
        posicionDeNota({ s: 1, f: 5 }, V).y
      );
    };
    expect(sep(VARIANTES.profunda.profundidad)).toBeLessThan(sep(0.05));
  });

  it("los trastes van de izquierda a derecha, y al revés para zurdos", () => {
    const V = vista(0.2);
    const xs = [0, 3, 7, 12].map((f) => posicionDeNota({ s: 3, f }, V).x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    const Z = vista(0.2, true);
    const a = posicionDeNota({ s: 3, f: 2 }, V);
    const b = posicionDeNota({ s: 3, f: 2 }, Z);
    expect(a.x + b.x).toBeCloseTo(1000);
  });

  it("el centro del mástil queda un poco a la derecha, por los nombres de las cuerdas", () => {
    expect(proyectar(0.5, 0.7, vista(0.4)).x).toBeCloseTo(515);
    expect(proyectar(0.5, 0.7, vista(0.4, true)).x).toBeCloseTo(485);
    expect(uDeTraste(0, vista(0))).toBeCloseTo(0.5 / 13);
  });

  it("la variante plana queda como el mástil original (a menos de dos píxeles)", () => {
    const V = vista(VARIANTES.plana.profundidad);
    // fórmula de la app original
    const original = (u: number, z: number) => ({
      x: 1000 * (0.515 + (u - 0.5) * (1 - 0.045 * z) * 0.9),
      y: 400 * (0.875 - 0.49 * z),
    });
    for (const u of [0, 0.3, 1])
      for (const z of [0, 0.4, 1]) {
        const p = proyectar(u, z, V);
        const q = original(u, z);
        expect(Math.abs(p.x - q.x)).toBeLessThan(2);
        expect(Math.abs(p.y - q.y)).toBeLessThan(2);
      }
  });

  it("la 1ª cuerda baja si la cabecera la taparía, sin aplastar el mástil", () => {
    const v = vista(0.22); // 400 de alto: la 1ª cuerda va en 154
    const primera = (techo?: number) =>
      posicionDeNota({ s: 1, f: 5 }, { ...v, techo }).y;
    const sexta = (techo?: number) =>
      posicionDeNota({ s: 6, f: 5 }, { ...v, techo }).y;
    expect(primera()).toBeCloseTo(154);
    // una cabecera baja no la mueve
    expect(primera(100)).toBeCloseTo(154);
    // una alta la empuja: queda 20 px debajo
    expect(primera(167)).toBeCloseTo(187);
    // la 6ª no se mueve
    expect(sexta(167)).toBeCloseTo(sexta());
    // y hay un tope
    expect(primera(380)).toBeCloseTo(240);
  });

  it("los nombres de las cuerdas van en su columna si no entran", () => {
    // la pantalla grande: el mástil entero entra y queda lugar a la izquierda
    expect(
      necesitaCanal({ ...vista(0.22), ancho: 1440, ultimoTraste: 17 }),
    ).toBe(false);
    // el celular: el mástil se desliza
    expect(
      necesitaCanal({ ...vista(0.22), ancho: 390, ultimoTraste: 17 }),
    ).toBe(true);
    // entra sin deslizar, pero la primera nota tocaría los nombres
    expect(anchoMinimo(10)).toBeLessThanOrEqual(700);
    expect(
      necesitaCanal({
        ...vista(0.22),
        ancho: 700,
        primerTraste: 3,
        ultimoTraste: 12,
      }),
    ).toBe(true);
  });

  it("al tocar entre dos notas gana la más cercana", () => {
    const centros = [
      { i: 1, x: 100, y: 100 },
      { i: 2, x: 130, y: 100 },
      { i: 3, x: 100, y: 135 },
    ];
    expect(masCercana(centros, 112, 100)).toBe(1);
    expect(masCercana(centros, 118, 100)).toBe(2);
    expect(masCercana(centros, 100, 120)).toBe(3);
    expect(masCercana([], 0, 0)).toBeNull();
  });

  it("los arcos suben más cuanto más lejos van", () => {
    const p = { x: 100, y: 200, escala: 1 };
    const cerca = controlDeArco(p, { x: 150, y: 200 });
    const lejos = controlDeArco(p, { x: 500, y: 200 });
    expect(lejos.y).toBeLessThan(cerca.y);
    expect(enCurva(p, cerca, { x: 150, y: 200 }, 0)).toEqual({
      x: 100,
      y: 200,
    });
    expect(enCurva(p, cerca, { x: 150, y: 200 }, 1)).toEqual({
      x: 150,
      y: 200,
    });
  });
});

const nota = (s: number, f: number, tipo: NotaVisible["tipo"]): NotaVisible => {
  const n = TODAS_LAS_NOTAS.find((x) => x.s == s && x.f == f)!;
  return { ...n, tipo };
};

describe("enlaces", () => {
  it("el recorrido une notas seguidas y se desvanece", () => {
    const t = [
      { i: 1, t: 0, tipo: "r" as const },
      { i: 2, t: 0.5, tipo: "c" as const },
      { i: 3, t: 4, tipo: "r" as const }, // después de una pausa: no se une
      { i: 4, t: 4.4, tipo: "t" as const },
    ];
    const l = recorrido(t, 5);
    expect(l.map((x) => [x.de, x.a])).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(l[1].ultimo).toBe(true);
    expect(l[0].vida).toBeLessThan(l[1].vida);
    expect(recorrido(t, 20)).toEqual([]);
  });

  it("cada tensión resuelve un traste más abajo", () => {
    const n = [nota(2, 6, "t"), nota(3, 5, "r"), nota(1, 0, "t")];
    expect(resoluciones(n, 0)).toEqual([{ de: n[0].i, a: n[0].i - 1 }]);
    expect(resoluciones(n, 6)).toEqual([]);
  });

  it("después de una tensión sugiere su resolución", () => {
    const t = nota(2, 6, "t");
    const r = nota(2, 5, "r");
    expect(sugeridas(t, [t, r, nota(3, 5, "r")])).toEqual([r.i]);
  });

  it("si no, sugiere los reposos más cercanos", () => {
    const u = nota(3, 7, "c");
    const n = [
      u,
      nota(3, 9, "r"),
      nota(4, 7, "r"),
      nota(2, 12, "r"),
      nota(3, 5, "c"),
    ];
    expect(sugeridas(u, n)).toEqual([n[2].i, n[1].i]);
    // reposos del acorde que viene
    expect(sugeridas(u, n, 2, new Set([n[4].i]))).toEqual([n[4].i]);
    expect(sugeridas(undefined, n)).toEqual([]);
  });
});
