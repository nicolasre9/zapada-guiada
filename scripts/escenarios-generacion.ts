// Escenarios para comparar la generación del núcleo con la de la app original.
// Los usa scripts/fixtures-generacion.ts y src/core/generacion/original.test.ts.
import { tema } from "../src/core/datos/temas";

export interface Escenario {
  semilla: number;
  estado: {
    song: ReturnType<typeof tema>;
    df: { n: number; f: number; j: number; t: number };
    tec: { h: number; p: number; s: number; b: number; v: number };
    lvl: number;
    zona: string;
    ran: "todo" | "medio";
    len: number;
    mode: string;
    riff: null;
  };
}

const DF = [
  [1, 0, 1, 0],
  [2, 0, 1, 1],
  [2, 1, 1, 1],
  [2, 1, 2, 2],
  [3, 1, 2, 2],
  [3, 2, 2, 2],
  [4, 2, 2, 2],
  [4, 3, 3, 2],
  [5, 3, 3, 3],
  [5, 3, 4, 3],
];
const CANCIONES = [0, 3, 4, 7, 8, 11, 12, 13, 14, 6];
const TODAS = { h: 1, p: 1, s: 1, b: 1, v: 1 };
const ALGUNAS = { h: 0, p: 1, s: 0, b: 1, v: 0 };

export const ESCENARIOS: Escenario[] = Array.from({ length: 60 }, (_, i) => {
  const ran = i % 6 == 5 ? "medio" : "todo";
  const zonas =
    ran == "medio" ? ["todo", "2", "3"] : ["todo", "todo", "2", "5", "0", "6"];
  const [n, f, j, t] = DF[(i * 3) % 10];
  return {
    semilla: 1000 + i * 7,
    estado: {
      song: tema(CANCIONES[i % CANCIONES.length]),
      df: { n, f, j, t },
      tec: i % 7 == 3 ? ALGUNAS : TODAS,
      lvl: i % 4,
      zona: zonas[i % zonas.length],
      ran,
      len: (i >> 1) % 2,
      mode: i % 3 == 0 ? "solo" : "preg",
      riff: null,
    },
  };
});

interface EventoLike {
  b: number;
  d: number;
  m: number;
  t?: string;
  x?: string;
  go?: number;
  n: { s: number; f: number };
  P?: { i: number }[];
  [k: string]: unknown;
}

/** Forma comparable de una lista de eventos (sin referencias circulares). */
export const serializar = (l: unknown) =>
  (l as EventoLike[]).map(({ P, n, ...e }) => ({
    ...e,
    s: n.s,
    f: n.f,
    ...(P ? { P: P.map((x) => x.i).join(".") } : {}),
  }));
