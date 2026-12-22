/*
 * Fábrica de riffs. Un riff son cuatro piezas independientes: ritmo (n, con
 * semilla a), dibujo (d, con semilla b), remate (e) y toque (q). Con las mismas
 * semillas da siempre el mismo riff, así se puede guardar y compartir.
 * Portado del original manteniendo el orden de las llamadas al azar.
 */
import { crearAzar } from "../azar";
import { GENEROS } from "../datos/generos";
import { MODOS } from "../teoria/datos";
import type { Acorde, Tono } from "../teoria/tipos";
import type { Generador } from "./generador";
import { AL_AIRE } from "./mastil";
import type { Adorno, Llegada, NotaMastil } from "./tipos";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export type DibujoId = "pedal" | "escala" | "salto" | "motivo";
export type RemateId = "igual" | "sube" | "baja" | "calla" | "quinta";
export type ToqueId = "limpio" | "mute" | "quintas" | "ligado";

/** Ajustes de una nota del riff: corrida d pasos, silenciada o reemplazada. */
export interface EdicionNota {
  d?: number;
  mu?: number;
  /**
   * Reemplazada por otra: a cuántos semitonos de la fundamental del riff (así
   * se muda con los acordes) y en qué cuerda se eligió.
   */
  iv?: number;
  s?: number;
}

export interface Riff {
  /** Cantidad de notas: 0 pocas, 1 medias, 2 muchas. */
  n: number;
  /** Semilla del ritmo. */
  a: number;
  d: DibujoId;
  /** Semilla del dibujo. */
  b: number;
  e: RemateId;
  q: ToqueId;
  /** Ediciones por nota (índice en el plano). */
  ed: Record<number, EdicionNota>;
  /** 1 si sigue los acordes, 0 si queda sobre la tónica. */
  sg: number;
}

/** Un paso del riff en abstracto: [inicio, duración, escalón, quinta?]. */
export type Paso = [number, number, number] | [number, number, number, number];

/** Una nota del riff ya en la guitarra. */
export interface EventoRiff {
  b: number;
  d: number;
  /** Dónde se toca. */
  n: Pick<NotaMastil, "s" | "f" | "m">;
  m: number;
  t: Llegada;
  x: Adorno;
  /** Índice del paso en el plano. */
  id: number;
  /** Palm mute. */
  pm: boolean;
  /** Power chord (quinta). */
  pc: number;
  /** Quinta justa (7) o disminuida (6). */
  q5: number;
  /** Silenciada. */
  mu: number;
  rf: 1;
}

export const DIBUJOS: Record<DibujoId, [string, string]> = {
  pedal: [
    "Pedal",
    "La fundamental insiste abajo y cada tanto salta una nota arriba.",
  ],
  escala: ["Escalera", "Camina por notas vecinas, sube y baja."],
  salto: ["Saltos", "Va y viene entre la fundamental y la quinta o la octava."],
  motivo: ["Motivo", "Tres notas que se repiten corridas respecto del pulso."],
};
export const REMATES: [RemateId, string][] = [
  ["igual", "Se repite"],
  ["sube", "Sube"],
  ["baja", "Baja a casa"],
  ["calla", "Se calla"],
  ["quinta", "Quinta larga"],
];
export const TOQUES: [ToqueId, string][] = [
  ["limpio", "Suelto"],
  ["mute", "Apagado"],
  ["quintas", "Quintas"],
  ["ligado", "Ligado"],
];
export const CANTIDADES: [number, string][] = [
  [0, "Pocas"],
  [1, "Medias"],
  [2, "Muchas"],
];

type Celda = [number, number][];
/** Celdas de un tiempo para cada cantidad de notas, derecho y con swing. */
const CELDAS: Celda[][] = [
  [
    [[0, 4]],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 3],
      [3, 1],
    ],
    [[2, 2]],
    [],
  ],
  [
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 3],
      [3, 1],
    ],
    [[2, 2]],
    [
      [0, 2],
      [2, 1],
      [3, 1],
    ],
  ],
  [
    [
      [0, 1],
      [1, 1],
      [2, 2],
    ],
    [
      [0, 2],
      [2, 1],
      [3, 1],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
    [
      [0, 2],
      [2, 2],
    ],
  ],
];
const CELDAS_SWING: Celda[][] = [
  [
    [[0, 4]],
    [
      [0, 2],
      [2, 2],
    ],
    [[2, 2]],
    [],
  ],
  [
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 2],
      [2, 2],
    ],
    [[2, 2]],
    [[0, 4]],
  ],
  [
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 4 / 3],
      [4 / 3, 4 / 3],
      [8 / 3, 4 / 3],
    ],
    [
      [0, 2],
      [2, 2],
    ],
  ],
];

/** Generador con semilla del riff (az). */
const conSemilla = (s: number) => crearAzar(s).siguiente;

/** Una semilla nueva al azar (sem). */
export const semilla = (g: Generador) => (g.azar.siguiente() * 1e9) | 0;

/** Un riff nuevo al azar; en metal tiende a ir apagado (nuevoR). */
export function nuevoRiff(g: Generador): Riff {
  const az = g.azar;
  return {
    n: az.elegir([0, 1, 1, 2]),
    a: semilla(g),
    d: az.elegir(Object.keys(DIBUJOS) as DibujoId[]),
    b: semilla(g),
    e: az.elegir(REMATES)[0],
    q:
      g.estado.song.g == "metal"
        ? az.elegir(["mute", "mute", "quintas"] as const)
        : az.elegir(TOQUES)[0],
    ed: {},
    sg: g.estado.riff?.sg ?? 1,
  };
}

/** Escalones del riff según el modo, más la octava (escR). */
export function escalonesRiff(k: Tono): number[] {
  const M = MODOS[k.mo];
  const l =
    k.mo == "blues"
      ? M.f
      : k.mo == "frigio"
        ? [0, 1, 3, 5, 7, 10]
        : k.mo == "armonica"
          ? [0, 2, 3, 5, 7, 8, 11]
          : M.p;
  return [...l, 12];
}

/** El riff en abstracto: pasos y escalones para dos vueltas de dos compases (plano). */
export function plano(g: Generador, rf: Riff): Paso[] {
  const A = conSemilla(rf.a);
  const B = conSemilla(rf.b);
  const C_ = (GENEROS[g.estado.song.g].sw ? CELDAS_SWING : CELDAS)[rf.n];
  const p = () => C_[(A() * C_.length) | 0];
  let c0 = p();
  while (!c0.length || c0[0][0]) c0 = p();
  const cs = [c0, p(), A() < 0.55 ? c0 : p(), p()];
  const bar = cs.flatMap((c, i) => c.map(([b, d]) => [i * 4 + b, d]));
  const top = escalonesRiff(g.estado.song.k).length - 1;
  let i = 0;
  let dir = 1;
  const al = 2 + ((B() * 2) | 0);
  const mot = [0, 1 + ((B() * 3) | 0), 1 + ((B() * (top - 1)) | 0)];
  const sa = [top, 3, top - 1][(B() * 3) | 0];
  const ix = bar.map(([b, d], k) => {
    if (!k) return 0;
    if (rf.d == "pedal")
      return (b % 4 > 1 && B() < 0.7) || (d > 3 && B() < 0.5)
        ? 1 + ((B() * top) | 0)
        : 0;
    if (rf.d == "escala") {
      if (i + dir > al + 1 || i + dir < 0) dir = -dir;
      else if (B() < 0.15) dir = -dir;
      i = clamp(i + dir, 0, top);
      return i;
    }
    if (rf.d == "salto")
      return k % 2 ? (B() < 0.75 ? sa : 3) : B() < 0.8 ? 0 : 1;
    return mot[k % 3];
  });
  if (new Set(ix).size < 2 && ix.length > 1) ix[ix.length - 1] = 2;
  let l: Paso[] = [
    ...bar.map(([b, d], k): Paso => [b, d, ix[k]]),
    ...bar.map(([b, d], k): Paso => [b + 16, d, ix[k]]),
  ];
  const cut = 24;
  const e = rf.e;
  if (e != "igual") {
    l = l.filter((x) => x[0] < cut);
    const z = l[l.length - 1];
    if (z) z[1] = Math.min(z[1], cut - z[0]);
    if (e == "sube") l.push([24, 2, 0], [26, 2, 1], [28, 2, 2], [30, 2, 3]);
    if (e == "baja")
      l.push([24, 2, Math.min(4, top - 1)], [26, 2, 2], [28, 2, 1], [30, 2, 0]);
    if (e == "quinta") l.push([24, 7, 0, 1]);
  }
  return l;
}

/** La fundamental r lo más grave posible: [nota, cuerda, traste] (baja). */
export const bajo = (r: number): [number, number, number] => {
  const e = (((r - 4) % 12) + 12) % 12;
  const a = (((r - 9) % 12) + 12) % 12;
  return e < 9 ? [40 + e, 6, e] : [45 + a, 5, a];
};

/** De dónde cuelga el riff sobre el acorde c: su fundamental, o la del tono. */
export const raizDelRiff = (g: Generador, rf: Riff, c: Acorde) =>
  bajo(rf.sg && !c.t.includes(6) ? c.r : g.estado.song.k.r);

/** La nota más grave y la más aguda de la guitarra. */
const GRAVE = 40;
const AGUDA = 81;

/** Baja el riff a la guitarra sobre los acordes h y h+1 de la ventana (armar). */
export function armar(g: Generador, rf: Riff, h: number): EventoRiff[] {
  const S = g.estado;
  const L = escalonesRiff(S.song.k);
  const l = plano(g, rf);
  const out: EventoRiff[] = [];
  l.forEach(([b, d, i, P], id) => {
    const ed = rf.ed[id] || {};
    const c = g.acordeEn(h + (b >> 4));
    const [m0, s0, f0] = raizDelRiff(g, rf, c);
    const otra = ed.iv != null;
    const o = clamp(i + (ed.d || 0), -1, L.length + 2);
    const F = g.escalaSobre(c);
    let m =
      m0 +
      (o < 0
        ? L[L.length - 2] - 12
        : o < L.length
          ? L[o]
          : 12 + L[o - L.length + 1]);
    if (o < 0 && m < (s0 == 6 ? 40 : 45)) m = m0;
    if (otra) m = m0 + ed.iv!;
    if (!F.has(m % 12))
      m += F.has((m + 11) % 12) ? -1 : F.has((m + 1) % 12) ? 1 : 0;
    if (m < 40) m += 12;
    // la reemplazada se corre por las notas de la escala, no por el dibujo
    if (otra)
      for (let k = Math.abs(ed.d || 0); k > 0; k--) {
        const p = ed.d! > 0 ? 1 : -1;
        let x = m + p;
        while (x > GRAVE && x < AGUDA && !F.has(x % 12)) x += p;
        if (x < GRAVE || x > AGUDA || !F.has(x % 12)) break;
        m = x;
      }
    const op: { s: number; f: number; m: number; w: number }[] = [];
    for (let s = otra ? 6 : s0; s >= (otra ? 1 : Math.max(2, s0 - 3)); s--) {
      const f = m - AL_AIRE[s - 1];
      if (f >= 0 && f < 16)
        op.push({
          s,
          f,
          m,
          w:
            Math.max(0, f - f0 - 3.2) * 3 +
            Math.max(0, f0 - 1 - f) * (f0 > 1 ? 2 : 0) +
            Math.abs(s0 - s) * 0.15,
        });
    }
    op.sort((x, y) => x.w - y.w);
    // la reemplazada, en la cuerda que se eligió mientras la nota esté ahí
    const f = otra && ed.s ? m - AL_AIRE[ed.s - 1] : -1;
    const n =
      f >= 0 && f < 18 ? { s: ed.s!, f, m } : op[0] || { s: s0, f: f0, m: m0 };
    const ac = o != 0 || otra;
    const q = rf.q;
    const pc =
      (P && (!otra || n.s > 3)) ||
      (q == "quintas" && (d > 1.9 || ac) && n.s > 3)
        ? 1
        : 0;
    const pm =
      !pc && ((q == "mute" && !ac && d < 4) || (q == "quintas" && d < 2));
    out.push({
      b,
      d,
      n,
      m: n.m,
      t: "",
      x: d > 5 && !pc ? "v" : "",
      id,
      pm,
      pc,
      q5: pc && !F.has((n.m + 7) % 12) && F.has((n.m + 6) % 12) ? 6 : 7,
      mu: ed.mu ? 1 : 0,
      rf: 1,
    });
  });
  if (rf.q == "ligado")
    out.forEach((e, k) => {
      const p = out[k - 1];
      if (
        !p ||
        p.mu ||
        e.mu ||
        p.t ||
        p.pc ||
        e.pc ||
        p.n.s != e.n.s ||
        p.n.f == e.n.f ||
        Math.abs(p.b + p.d - e.b) > 0.01 ||
        Math.abs(p.n.f - e.n.f) > 4
      )
        return;
      e.t = e.n.f > p.n.f ? "h" : "p";
    });
  return out;
}
