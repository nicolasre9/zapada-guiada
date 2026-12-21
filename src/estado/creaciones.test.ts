import { describe, expect, it } from "vitest";

import {
  TODAS_LAS_NOTAS,
  insertarNota,
  tema,
  tomaVacia,
  type Evento,
  type Riff,
  type Toma,
} from "@/core";
import { textoDeLoSumado } from "@/components/creaciones/PanelCreaciones";

import {
  copiaDeSeguridad,
  leerCopia,
  listaDeCreaciones,
  nombreDelArchivo,
  sumarCopia,
} from "./creaciones";
import {
  MAX_FRASES,
  eventosDeFrase,
  leerFrases,
  mismaFrase,
  nombreDeFrase,
  notasDeFrase,
  type FraseGuardada,
  type RiffGuardado,
} from "./frases";
import { migrar } from "./zapada";

const N = (s: number, f: number) =>
  TODAS_LAS_NOTAS.find((n) => n.s == s && n.f == f)!;

const evento = (b: number, s: number, f: number): Evento => ({
  b,
  d: 2,
  n: N(s, f),
  P: [N(1, 5), N(1, 8), N(2, 5)],
  m: N(s, f).m,
  t: "",
  x: "",
  ok: 1,
});

const frase = (id: string, creada = 10, n = "Frase " + id): FraseGuardada => ({
  id,
  n,
  creada,
  cancion: tema(0),
  bpm: 70,
  notas: notasDeFrase([evento(0, 1, 5), evento(2, 1, 8), evento(4, 2, 5)]),
});

const toma = (id: string, creada: number): Toma => ({
  ...insertarNota(
    tomaVacia({
      id,
      n: "Toma " + id,
      creada,
      bpm: 80,
      acomp: "clic",
      cancion: tema(1),
      compases: 1,
    }),
    { b: 0, d: 4, s: 3, f: 7 },
  )!.toma,
});

const riff = (n: string, a = 1, t?: number): RiffGuardado => ({
  n,
  r: {
    n: 1,
    a,
    d: "escala",
    b: 2,
    e: "sube",
    q: "limpio",
    ed: {},
    sg: 0,
  } satisfies Riff,
  ...(t ? { t } : {}),
});

describe("frases favoritas", () => {
  it("se guardan y vuelven igual que como las armó la página", () => {
    const base = [evento(0, 1, 5), { ...evento(2, 2, 6), t: "h" as const }];
    const f = { ...frase("a"), notas: notasDeFrase(base) };
    const otra = eventosDeFrase(JSON.parse(JSON.stringify(f)) as FraseGuardada);
    expect(otra.map((e) => [e.b, e.d, e.n, e.m, e.t, e.x])).toEqual(
      base.map((e) => [e.b, e.d, e.n, e.m, e.t, e.x]),
    );
    expect(otra[0].P).toEqual(base[0].P);
    // las notas son las del mástil, no copias
    expect(otra[0].n).toBe(N(1, 5));
  });

  it("reconoce la misma frase", () => {
    expect(mismaFrase(frase("a").notas, frase("b").notas)).toBe(true);
    const n = frase("a").notas.slice();
    n[1] = { ...n[1], i: n[1].i + 1 };
    expect(mismaFrase(frase("a").notas, n)).toBe(false);
  });

  it("al leer descarta lo que no se entiende, de a una", () => {
    const mala = { ...frase("x"), notas: [{ b: 0, d: 1, i: 999, m: 1 }] };
    expect(
      leerFrases([
        frase("a"),
        mala,
        frase("a"),
        null,
        { ...frase("b"), n: "" },
      ]),
    ).toEqual([frase("a")]);
    expect(leerFrases("no")).toEqual([]);
    const muchas = Array.from({ length: MAX_FRASES + 5 }, (_, i) =>
      frase(String(i)),
    );
    expect(leerFrases(muchas)).toHaveLength(MAX_FRASES);
  });

  it("el nombre sigue el primer número libre", () => {
    expect(nombreDeFrase([], "Niebla")).toBe("Frase 1 · Niebla");
    expect(
      nombreDeFrase([frase("a", 1, "Frase 4 · X"), frase("b")], "Niebla"),
    ).toBe("Frase 5 · Niebla");
  });

  it("lo guardado se migra sin perderlas, y descarta canciones y riffs rotos", () => {
    const S = migrar(
      JSON.stringify({
        v2: 1,
        frs: [frase("a"), { roto: 1 }],
        mis: [tema(2), { n: "rota", c: [] }],
        rfs: [riff("Bajo"), { n: "" }, null],
      }),
    );
    expect(S.frs).toEqual([frase("a")]);
    expect(S.mis.map((s) => s.n)).toEqual([tema(2).n]);
    expect(S.rfs.map((r) => r.n)).toEqual(["Bajo"]);
    expect(migrar(null).frs).toEqual([]);
  });
});

describe("Mis creaciones", () => {
  it("todo en una lista, lo más nuevo primero y lo sin fecha al final", () => {
    const S = {
      mis: [tema(3)],
      rfs: [riff("Viejo"), riff("Nuevo", 2, 30)],
      frs: [frase("f", 20)],
    };
    const l = listaDeCreaciones(S, [toma("t", 40)]);
    expect(l.map((c) => [c.tipo, c.nombre])).toEqual([
      ["toma", "Toma t"],
      ["riff", "Nuevo"],
      ["frase", "Frase f"],
      ["riff", "Viejo"],
      ["cancion", tema(3).n],
    ]);
    // lo que hace falta para abrir cada cosa
    expect(l.map((c) => c.clave)).toEqual(["t", "1", "f", "0", "0"]);
    expect(l[0]).toMatchObject({ bpm: 80, fecha: 40, de: tema(1).n });
    expect(l[4]).toMatchObject({ tono: tema(3).k, bpm: tema(3).bpm });
  });
});

describe("copia de seguridad", () => {
  const S = { mis: [tema(3)], rfs: [riff("Bajo")], frs: [frase("f")] };

  it("ida y vuelta", () => {
    const c = copiaDeSeguridad(S, [toma("t", 5)], 99);
    const l = leerCopia(JSON.stringify(c))!;
    expect(l.mis).toEqual(S.mis);
    expect(l.rfs).toEqual(S.rfs);
    expect(l.frs).toEqual(S.frs);
    expect(l.tomas.map((t) => t.id)).toEqual(["t"]);
  });

  it("un archivo que no es una copia no se lee", () => {
    for (const x of ["", "{", "[]", "{}", '{"app":"otra"}'])
      expect(leerCopia(x)).toBeNull();
    // una copia con partes rotas: se queda lo que se entiende
    expect(
      leerCopia(JSON.stringify({ app: "zapada-guiada", tomas: 3, frs: [1] })),
    ).toMatchObject({ mis: [], rfs: [], frs: [], tomas: [] });
  });

  it("se suma sin pisar ni repetir", () => {
    const c = leerCopia(
      JSON.stringify(
        copiaDeSeguridad(
          {
            mis: [tema(3), tema(4)],
            rfs: [riff("Bajo"), riff("Bajo", 7)],
            frs: [frase("f"), frase("g", 50)],
          },
          [toma("t", 5), toma("u", 6)],
        ),
      ),
    )!;
    const r = sumarCopia(S, [toma("t", 5)], c, 100);
    expect(r.mis.map((s) => s.n)).toEqual([tema(3).n, tema(4).n]);
    // mismo nombre, otro riff: entra con un número
    expect(r.rfs.map((x) => x.n)).toEqual(["Bajo", "Bajo 2"]);
    expect(r.frs.map((f) => f.id)).toEqual(["g", "f"]);
    expect(r.tomas.map((t) => t.id)).toEqual(["u", "t"]);
    expect(r.sumadas).toEqual({ cancion: 1, riff: 1, frase: 1, toma: 1 });
    expect(r.sinLugar).toBe(0);
    // sumar lo mismo otra vez no cambia nada
    const otra = sumarCopia(r, r.tomas, c, 100);
    expect(otra.sumadas).toEqual({ cancion: 0, riff: 0, frase: 0, toma: 0 });
  });

  it("respeta el tope de tomas", () => {
    const c = { ...copiaDeSeguridad(S, [toma("a", 1), toma("b", 2)]) };
    const r = sumarCopia(S, [toma("t", 5)], c, 2);
    expect(r.tomas).toHaveLength(2);
    expect(r.sinLugar).toBe(1);
  });

  it("cuenta lo que se sumó", () => {
    const n = { toma: 0, riff: 0, cancion: 0, frase: 0 };
    expect(textoDeLoSumado(n, 0)).toBe("No había nada nuevo: todo ya estaba.");
    expect(textoDeLoSumado({ ...n, toma: 1 }, 0)).toBe("Se sumó 1 toma.");
    expect(textoDeLoSumado({ ...n, toma: 2, riff: 1, frase: 3 }, 2)).toBe(
      "Se sumaron 2 tomas, 1 riff y 3 frases. 2 tomas no entraron: llegaste al tope de 100.",
    );
  });

  it("el archivo lleva la fecha", () => {
    expect(nombreDelArchivo(new Date(2026, 11, 5))).toBe(
      "zapada-guiada-2026-12-05.json",
    );
  });
});
