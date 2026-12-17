/*
 * Generación de frases y solos.
 *
 * Portado del código original manteniendo exactamente el orden de las llamadas
 * al azar: con la misma semilla da las mismas frases que la app original
 * (ver original.test.ts). Por eso algunas expresiones conservan su forma
 * compacta; los nombres de los métodos dicen qué hacen y el nombre original
 * queda entre paréntesis.
 */
import type { Azar } from "../azar";
import { acorde, adapta, iv, kind } from "../teoria/acordes";
import { MODOS } from "../teoria/datos";
import { md } from "../teoria/notas";
import type { Acorde, AcordeId, NotaMidi } from "../teoria/tipos";
import {
  RANGOS,
  TODAS_LAS_NOTAS,
  ZONAS,
  piso,
  porAltura,
  zonasElegidas,
} from "./mastil";
import {
  NOTAS_POR_NIVEL,
  RITMOS_FIJOS,
  SALTOS,
  ritmos,
  type Ritmo,
} from "./ritmos";
import type { EstadoGeneracion, Evento, NotaMastil, VueltaSolo } from "./tipos";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Opciones de una frase (gen). */
interface OpcionesFrase {
  /** Notas de donde sale (por defecto, la zona actual). */
  P?: NotaMastil[];
  /** Ritmos candidatos. */
  RH?: Ritmo[];
  /** Saltos permitidos (si la dificultad es baja). */
  st?: number[];
  /** Cuánto premia ir hacia lo agudo. */
  hi?: number;
}

/** Hasta dónde trepa el solo: por el medio del mástil o, si hay lugar, más allá del 12. */
export const TREPADAS = [
  { sub: [7, 10], c1: 72, c2: 74, cli: [9, 12], tz: 4, v: [7, 12] },
  { sub: [9, 12], c1: 75, c2: 77, cli: [12, 15], tz: 5, v: [9, 15] },
] as const;
type Trepada = (typeof TREPADAS)[number];

/** Secciones del solo, con lo que se le dice al que toca. */
export const SECCIONES_SOLO = [
  {
    n: "Arranque",
    e: 0.2,
    I: 0,
    t: [
      "Tocá una idea corta y dejala respirar. Guardala: es la que vas a usar en todo el solo.",
      "Repetila casi igual, para que se reconozca. El silencio también cuenta.",
    ],
    pr: "Tres notas y mucho aire.",
  },
  {
    n: "Desarrollo",
    e: 0.45,
    I: 1,
    t: [
      "Volvé a tu idea y cambiale una sola cosa: el final, el ritmo o una nota más arriba.",
      "La misma idea otra vez, empezando desde una nota más aguda.",
    ],
    pr: "Volvé a tu idea, un poco más arriba.",
  },
  {
    n: "Subida",
    e: 0.72,
    I: 1,
    f: 1,
    t: [
      "Frases más cortas y más seguidas, siempre hacia lo agudo. Acá van bien los ligados y los slides.",
      "Seguí subiendo, sin llegar todavía a la nota más alta.",
    ],
    pr: "Más notas, siempre hacia lo agudo.",
  },
  {
    n: "Clímax",
    e: 1,
    I: 2,
    t: [
      "Una nota aguda y larga, con bend o vibrato. Que llegue y se quede.",
      "Sostené arriba. No hace falta correr: acá manda el sonido.",
    ],
    pr: "Buscá la nota más aguda de la zona clara.",
  },
  {
    n: "Cierre",
    e: 0.22,
    I: 0,
    t: [
      "Soltá. Volvé a la idea del principio y terminá en {T}, dejándola sonar.",
    ],
    pr: "Soltá todo y volvé a la idea del principio.",
  },
];

/** Vueltas por sección según la duración del solo (corto, largo). */
export const VUELTAS_POR_SECCION = [
  [1, 1, 1, 1, 1],
  [2, 2, 1, 2, 1],
] as const;

const R3: Ritmo[] = [
  [
    [0, 2],
    [2, 2],
    [4, 4],
    [8, 2],
    [10, 2],
    [12, 4],
    [16, 2],
    [18, 2],
    [20, 2],
    [22, 8],
  ],
  [
    [2, 2],
    [4, 2],
    [6, 2],
    [8, 6],
    [18, 2],
    [20, 2],
    [22, 2],
    [24, 7],
  ],
  [
    [0, 3],
    [3, 3],
    [6, 2],
    [8, 2],
    [10, 6],
    [16, 3],
    [19, 3],
    [22, 2],
    [24, 7],
  ],
];
const R4: Ritmo[] = [
  [
    [0, 14],
    [16, 4],
    [20, 11],
  ],
  [
    [0, 10],
    [12, 2],
    [14, 2],
    [16, 14],
  ],
  [
    [4, 12],
    [16, 6],
    [22, 9],
  ],
];
const R1: Ritmo[] = [RITMOS_FIJOS[0], RITMOS_FIJOS[1], RITMOS_FIJOS[4]];

export class Generador {
  /** En qué compás de la canción empieza la ventana de cuatro que suena (BO). */
  bo = 0;
  /** Zona donde se mueven las frases ahora (zz). */
  zz = 2;
  /** Hasta dónde trepa el solo actual (tr_). */
  tr: Trepada = TREPADAS[0];
  /** Notas del mapa (BC) y escala completa (CF) del tono, como clases de altura. */
  bc: number[] = [];
  cf: number[] = [];
  /** Notas visibles del mástil (MAPN) y sus alturas sin repetir (LAD). */
  mapn: NotaMastil[] = [];
  lad: NotaMidi[] = [];
  private pcm = new Map<AcordeId, Set<number>>();
  private fum = new Map<AcordeId, Set<number>>();

  constructor(
    /** Estado de la app; se lee en vivo, así que puede cambiar entre llamadas. */
    public estado: EstadoGeneracion,
    public azar: Azar,
  ) {}

  private get S() {
    return this.estado;
  }
  private rnd() {
    return this.azar.siguiente();
  }
  private pick<T>(l: readonly T[]): T {
    return this.azar.elegir(l);
  }

  /* ---------- mapa ---------- */

  /** Recalcula el mapa cuando cambia la canción, el tono, el nivel o el rango (mk). */
  actualizar() {
    const S = this.S;
    const V = S.mode == "solo" ? Math.max(2, S.lvl) : S.lvl;
    const k = S.song.k;
    const M = MODOS[k.mo];
    const f = (l: number[]) => l.map((x) => md(x + k.r));
    this.bc = f(V < 1 ? M.t : V < 3 ? M.p : M.f);
    this.cf = f(M.f);
    this.pcm = new Map();
    this.fum = new Map();
    const pcs = [
      ...new Set(S.song.c.flatMap((c) => [...this.notasDelMapa(acorde(c))])),
    ];
    this.mapn = TODAS_LAS_NOTAS.filter(
      (n) =>
        n.f >= this.primerTraste &&
        n.f <= this.ultimoTraste &&
        pcs.includes(n.m % 12),
    );
    this.lad = [...new Set(this.mapn.map((n) => n.m))].sort((a, b) => a - b);
  }

  /** Clases de altura del mapa sobre un acorde (PC). Siempre incluye un reposo. */
  notasDelMapa(c: Acorde): Set<number> {
    let s = this.pcm.get(c.id);
    if (!s) {
      const l = adapta(this.bc, c, this.S.song.k, this.cf);
      if (!l.some((m) => kind(m, c) == "r")) l.push(c.r);
      s = new Set(l);
      this.pcm.set(c.id, s);
    }
    return s;
  }

  /** Escala completa sobre un acorde (FU). */
  escalaSobre(c: Acorde): Set<number> {
    let s = this.fum.get(c.id);
    if (!s) {
      s = new Set(adapta(this.cf, c, this.S.song.k, this.cf));
      this.fum.set(c.id, s);
    }
    return s;
  }

  /** ¿La nota está en el mapa sobre ese acorde? */
  vale = (m: NotaMidi, c: Acorde) => this.notasDelMapa(c).has(m % 12);

  /** Notas visibles del mapa sobre un acorde (MP). */
  notasSobre = (c: Acorde) => this.mapn.filter((n) => this.vale(n.m, c));

  get primerTraste() {
    return RANGOS[this.S.ran][0];
  }
  get ultimoTraste() {
    return RANGOS[this.S.ran][1];
  }
  /** Cantidad de trastes a la vista (NF). */
  get trastesVisibles() {
    return this.ultimoTraste - this.primerTraste + 1;
  }
  /** Zonas que entran en el rango visible (ZK). */
  zonasVisibles() {
    return ZONAS.map((z, i) => i).filter(
      (i) =>
        ZONAS[i][0] >= this.primerTraste && ZONAS[i][1] <= this.ultimoTraste,
    );
  }
  /** Zonas vecinas visibles (veci); con varias elegidas, solo entre ellas. */
  vecinas(z: number) {
    const el = this.todas ? null : this.elegidas;
    return [z - 1, z + 1].filter(
      (i) => this.zonasVisibles().includes(i) && (!el || el.includes(i)),
    );
  }
  /** Notas de donde salen las frases en una zona; se agranda si quedan pocas (pz). */
  zonaFrases(z: number): NotaMastil[] {
    let [a, b] = ZONAS[z];
    let l: NotaMastil[];
    do l = this.mapn.filter((n) => n.f >= a && n.f <= b && n.m > piso(b));
    while (l.length < 3 && (a--, b++, b < 22));
    const q = this.S.lvl < 2 ? l.filter((n) => n.s > 1 && n.s < 5) : l;
    return porAltura(q.length > 2 ? q : l);
  }

  /* ---------- la canción y la ventana ---------- */

  get compases() {
    return this.S.song.c.length;
  }
  /** Compás de la canción para el compás b de la ventana (ix). */
  indice = (b: number) => md(this.bo + b, this.compases);
  /** Acorde del compás b de la ventana (ch). */
  acordeEn = (b: number) => acorde(this.S.song.c[this.indice(b)]);
  /** Tónica (TO). */
  get tonica() {
    return this.S.song.k.r;
  }
  /** El acorde que hace de casa: el primero sobre la tónica, o la tríada de la tónica. */
  casa(): AcordeId {
    const k = this.S.song.k;
    const i = this.S.song.c.findIndex(
      (c) => acorde(c).r == k.r && !acorde(c).t.includes(6),
    );
    return i < 0 ? k.r + ":" + (MODOS[k.mo].m ? "m" : "M") : this.S.song.c[i];
  }
  /** Corre f con la ventana empezando en el compás bo (conBO). */
  conVentana<T>(bo: number, f: () => T): T {
    const o = this.bo;
    this.bo = bo;
    try {
      return f();
    } finally {
      this.bo = o;
    }
  }
  private get todas() {
    return this.S.zona == "todo";
  }
  /** Las zonas elegidas que se ven (todas las visibles con "todo"). */
  private get elegidas(): number[] {
    const l = zonasElegidas(this.S.zona);
    if (!l) return this.zonasVisibles();
    const v = l.filter((z) => this.zonasVisibles().includes(z));
    return v.length ? v : l;
  }
  /**
   * Las zonas elegidas juntadas en tramos seguidos, de grave a agudo, como
   * [primer traste, último traste]: "0,1,3" da [0, 6] y [7, 10].
   */
  private get tramos(): [number, number][] {
    const l: [number, number][] = [];
    let ant = -9;
    for (const z of this.elegidas) {
      if (z == ant + 1) l[l.length - 1][1] = ZONAS[z][1];
      else l.push([ZONAS[z][0], ZONAS[z][1]]);
      ant = z;
    }
    return l;
  }
  /** Si el traste f cae en un hueco entre dos tramos elegidos (nunca con "todo"). */
  private enHueco(f: number) {
    if (this.todas) return false;
    const T = this.tramos;
    return (
      f > T[0][1] &&
      f < T[T.length - 1][0] &&
      !T.some(([a, b]) => f >= a && f <= b)
    );
  }
  /** Si las frases pueden cambiar de zona: todo el mástil o varias zonas. */
  private get seMueve() {
    return this.todas || this.elegidas.length > 1;
  }

  /* ---------- frases ---------- */

  /**
   * Una frase de dos compases (gen). off 0 es la pregunta, 2 la respuesta;
   * close pide que termine en reposo. Prueba 140 candidatas y se queda con la
   * que mejor suena sobre los acordes.
   */
  frase(off: number, close: boolean, O: OpcionesFrase = {}): Evento[] {
    const S = this.S;
    const P = O.P || this.zonaFrases(this.zz);
    const N = P.length;
    const Q = S.df;
    const RR = O.RH || [
      ...ritmos(this.azar, NOTAS_POR_NIVEL[Q.n], Q.f),
      ...(Q.f == 1
        ? RITMOS_FIJOS.filter(
            (x) => Math.abs(x.length - NOTAS_POR_NIVEL[Q.n]) < 2,
          )
        : []),
    ];
    let best: Omit<Evento, "m" | "t" | "x">[] | undefined;
    let bs = -1e9;
    for (let t = 0; t < 140; t++) {
      const r = this.pick(RR);
      let i = (this.rnd() * N) | 0;
      let s = this.rnd() * 2.5;
      const ix = r.map((e, k) => {
        if (k)
          i = clamp(
            i + this.pick(O.st && Q.j < 3 ? O.st : SALTOS[Q.j]),
            0,
            N - 1,
          );
        return i;
      });
      if (r === RITMOS_FIJOS[7]) {
        ix[2] = ix[0];
        ix[3] = ix[1];
      }
      r.forEach(([b, d], k) => {
        const m = P[ix[k]].m;
        const c = this.acordeEn(off + (b >> 4));
        const o = this.acordeEn(2 + (b >> 4));
        const last = k == r.length - 1;
        if (!this.vale(m, c)) s -= d > 2 ? 8 : 4;
        if (d > 3) {
          if (kind(m, c) == "t") s -= 6;
          if (!off && kind(m, o) == "t") s -= 2;
        }
        if (k && ix[k] == ix[k - 1]) s -= 2;
        if (
          k &&
          ix[k] != ix[k - 1] &&
          P[ix[k]].s == P[ix[k - 1]].s &&
          Math.abs(r[k - 1][0] + r[k - 1][1] - b) < 0.01
        )
          s += 0.8 * Math.min(1, 6 / r.length);
        if (k && Math.abs(m - P[ix[k - 1]].m) > 5)
          s += Q.j == 4 ? 0.5 : Q.j == 3 ? -0.2 : -1.5;
        if (last) {
          const q = kind(m, c);
          if (close) s += q == "r" ? (iv(m, c) == 7 ? 2 : 4) : -6;
          else if (
            kind(m, o) == "r" &&
            P.filter((n) => kind(n.m, o) == "r").length < 2
          )
            s -= 4;
          else s += q == "c" ? 3 : iv(m, c) == 7 ? 2 : q == "r" ? 0 : -6;
          if (!close && m % 12 == this.tonica) s -= 3;
        }
      });
      if (new Set(ix).size < Math.min(3, r.length)) s -= 3;
      if (O.hi)
        ix.forEach((x, k) => {
          s += ((x / N) * O.hi! * r[k][1]) / 6;
          if (S.tec.b && r[k][1] > 5 && P[x].f > 6 && P[x].s < 3) s += 1.5;
        });
      if (s > bs) {
        bs = s;
        best = r.map(([b, d], k) => ({ b, d, P, n: P[ix[k]] }));
      }
    }
    return this.encaja(
      this.adorna(
        best!.map((e) => ({ ...e, m: e.n.m, t: "", x: "" })),
        off,
        close,
        1,
      ),
      off,
    );
  }

  /**
   * Corrige lo que el acorde de abajo no banca: notas fuera de su mapa y notas
   * largas en tensión (encaja). Devuelve la misma lista si no cambió nada.
   */
  encaja(l: Evento[], off: number): Evento[] {
    let q = 0;
    const a: Evento[] = l.map((e) => {
      const c = this.acordeEn(off + (e.b >> 4));
      const mal = (n: NotaMastil) =>
        !this.vale(n.m, c) || (e.d > 3 && kind(n.m, c) == "t");
      const bm =
        e.x == "b" &&
        (!this.escalaSobre(c).has(e.m % 12) || kind(e.m, c) == "t");
      if (!mal(e.n) && !bm) return { ...e };
      q = 1;
      const i = e.P.indexOf(e.n);
      let z = e.n;
      if (mal(z))
        for (let d = 1; d < e.P.length; d++) {
          const o = [e.P[i - d], e.P[i + d]].find((n) => n && !mal(n));
          if (o) {
            z = o;
            break;
          }
        }
      return {
        ...e,
        n: z,
        m: z.m,
        x: z.f && this.S.tec.v && e.x ? "v" : "",
        go: 0,
      };
    });
    if (!q) return l;
    a.forEach((e, k) => {
      if (!e.t) return;
      const p = a[k - 1];
      const d = p ? e.n.f - p.n.f : 0;
      if (
        !p ||
        p.n.s != e.n.s ||
        p.x == "b" ||
        !d ||
        (e.t == "h" && d < 0) ||
        (e.t == "p" && d > 0) ||
        (e.t == "s" && (Math.abs(d) < 2 || !e.n.f || !p.n.f)) ||
        Math.abs(d) > 5
      )
        e.t = "";
    });
    return a;
  }

  /**
   * Decide cómo se llega a cada nota (ligado o slide) y qué se le hace
   * (bend o vibrato) según la dificultad y las técnicas permitidas (orn).
   * Modifica la lista y la devuelve.
   */
  adorna(l: Evento[], off: number, close: boolean, pb = 1): Evento[] {
    const S = this.S;
    const tq = [0, 0.35, 0.8, 1][S.df.t];
    pb *= [0, 0.35, 0.75, 1][S.df.t];
    l.forEach((e, k) => {
      if (e.ok) return;
      e.ok = 1;
      const p = l[k - 1];
      const c = this.acordeEn(off + (e.b >> 4));
      const last = k == l.length - 1;
      const T = S.tec;
      e.t = e.x = "";
      e.m = e.n.m;
      if (
        p &&
        p.n.s == e.n.s &&
        p.x != "b" &&
        Math.abs(p.b + p.d - e.b) < 0.01 &&
        (S.df.t > 2 || !(p.t && l[k - 2]?.t)) &&
        this.rnd() < tq
      ) {
        const d = e.n.f - p.n.f;
        const o: ("h" | "p" | "s")[] = [];
        if (d > 0 && T.h) o.push("h", "h");
        if (d < 0 && T.p) o.push("p", "p");
        if (Math.abs(d) > 1 && T.s && p.d >= 2 && e.n.f && p.n.f) o.push("s");
        if (d && o.length) e.t = this.pick(o);
      }
      if (e.d > 5) {
        const g = e.n.m + 2;
        const q = kind(g, c);
        if (
          T.b &&
          !e.t &&
          e.n.s < 4 &&
          e.n.f > 6 &&
          this.escalaSobre(c).has(g % 12) &&
          q != "t" &&
          (!last || (close ? q == "r" : g % 12 != this.tonica)) &&
          !l.some((z) => z.x == "b") &&
          this.rnd() < pb
        ) {
          e.x = "b";
          e.m = g;
        } else if (T.v && S.df.t && e.n.f) e.x = "v";
      }
    });
    return l;
  }

  /** La mejor nota para terminar cerca de pv: en reposo si close, si no en color (fin). */
  final(
    P: NotaMastil[],
    pv: NotaMidi,
    c: Acorde,
    close: boolean,
    no: NotaMidi[] = [],
  ): NotaMastil {
    const w = (n: NotaMastil) =>
      Math.abs(n.m - pv) +
      (n.m == pv ? 4 : 0) +
      (no.includes(n.m) ? 5 : 0) +
      (close && iv(n.m, c) == 7 ? 2 : 0) +
      (this.vale(n.m, c) ? 0 : 70) +
      (kind(n.m, c) == (close ? "r" : "c")
        ? 0
        : kind(n.m, c) == "t"
          ? 60
          : close
            ? 40
            : 9);
    return [...P].sort((x, y) => w(x) - w(y))[0];
  }

  /** La respuesta que repite la pregunta y cierra en reposo (ending). */
  respuestaQueCierra(call: Evento[]): Evento[] {
    const a = call.map((e) => ({ ...e }));
    a.forEach((e, k) => {
      const c = this.acordeEn(2 + (e.b >> 4));
      const i = e.P.indexOf(e.n);
      if (k < a.length - 1) {
        if (e.d > 3 && kind(e.m, c) == "t") {
          if (e.x != "b" && i > 0) e.n = e.P[i - 1];
          e.ok = 0;
          if (e.go && e.n.s != a[k - 1].n.s) e.go = 0;
        } else if (k && !a[k - 1].ok) e.ok = 0;
        return;
      }
      e.ok = 0;
      e.go = 0;
      e.n = this.final(e.P, a[k - 1].n.m, c, true, [call[k].n.m, call[k].m]);
    });
    return this.encaja(this.deslizamientos(this.adorna(a, 2, true)), 2);
  }

  /** Las notas a las que se llega cambiando de zona por la misma cuerda van con slide (slides). */
  deslizamientos(l: Evento[]): Evento[] {
    const S = this.S;
    l.forEach((e, k) => {
      if (!e.go) return;
      const p = l[k - 1];
      if (p.n.s != e.n.s || p.x == "b") {
        e.go = 0;
        if (["h", "p", "s"].includes(e.t) && (p.n.s != e.n.s || p.x == "b"))
          e.t = "";
        return;
      }
      e.t =
        S.tec.s && S.df.t && e.n.f && p.n.f && Math.abs(e.n.f - p.n.f) > 1
          ? "s"
          : "";
      if (e.x == "b") {
        e.x = S.tec.v && e.n.f ? "v" : "";
        e.m = e.n.m;
      }
    });
    return l;
  }

  /**
   * Lleva la frase a la zona z a mitad de camino, deslizando por la misma
   * cuerda (travel). Devuelve la misma lista si no encontró cómo.
   */
  viaja(l: Evento[], z: number, off: number, close: boolean): Evento[] {
    const B = this.zonaFrases(z);
    const up = ZONAS[z][0] > Math.min(...l[0].P.map((n) => n.f)) ? 1 : -1;
    const N = l.length;
    const ks = l
      .map((e, k) => k)
      .slice(1)
      .sort(
        (a, b) =>
          Math.abs(a - N * 0.5) - Math.abs(b - N * 0.5) + (this.rnd() - 0.5),
      );
    for (const k of ks) {
      const p = l[k - 1];
      const e = l[k];
      const c = this.acordeEn(off + (e.b >> 4));
      const last = k == N - 1;
      if (Math.abs(p.b + p.d - e.b) > 0.01 || p.d < 2) continue;
      const T = B.filter((n) => {
        const d = (n.f - p.n.f) * up;
        const q = kind(n.m, c);
        return (
          n.s == p.n.s &&
          d > 1 &&
          d < 6 &&
          (e.d < 4 || q != "t") &&
          this.vale(n.m, c) &&
          (!last || (close ? q == "r" : q != "t" && n.m % 12 != this.tonica))
        );
      });
      if (!T.length) continue;
      const a = l.map((x) => ({ ...x }));
      const o = l.map((x) => x.P.indexOf(x.n));
      let i = B.indexOf(this.pick(T));
      a[k] = { ...a[k], P: B, n: B[i], go: 1, ok: 0 };
      if (a[k - 1].x == "b") a[k - 1].ok = 0;
      for (let j = k + 1; j < N; j++) {
        const d = o[j] - o[j - 1] || 1;
        const cj = this.acordeEn(off + (a[j].b >> 4));
        let x = clamp(i + d, 0, B.length - 1);
        if (x == i) x = clamp(i - d, 0, B.length - 1);
        if (a[j].d > 3 && kind(B[x].m, cj) == "t") x = x > 0 ? x - 1 : x + 1;
        i = x;
        a[j] = { ...a[j], P: B, n: B[i], ok: 0, go: 0 };
      }
      if (!last) {
        const z = a[N - 1];
        z.n = this.final(
          B,
          a[N - 2].n.m,
          this.acordeEn(off + (z.b >> 4)),
          close,
          close ? [] : this.lad.filter((m) => m % 12 == this.tonica),
        );
      }
      if (a[k - 1].x == "b") {
        a[k - 1].x = "";
        a[k - 1].m = a[k - 1].n.m;
        a[k - 1].ok = 1;
      }
      return this.encaja(this.deslizamientos(this.adorna(a, off, close)), off);
    }
    return l;
  }

  /** Una pregunta nueva, a veces en otra zona y a veces viajando a una vecina (newBase). */
  nuevaBase(): Evento[] {
    const el = this.elegidas;
    this.zz = this.todas
      ? this.pick(
          [0, 1, 1, 2, 2, 2, 3, 3, 4, 5, 6].filter(
            (z) => z != this.zz && this.zonasVisibles().includes(z),
          ),
        )
      : el.length > 1
        ? this.pick(el.filter((z) => z != this.zz))
        : el[0];
    const l = this.frase(0, false);
    if (!this.seMueve || l.length < 3 || this.rnd() > 0.7) return l;
    const v = this.vecinas(this.zz);
    if (!v.length) return l;
    const z = this.pick(v);
    const t = this.viaja(l, z, 0, false);
    if (t != l) this.zz = z;
    return t;
  }

  /** Una respuesta nueva que cierra, a veces viajando a una zona vecina (newAns). */
  nuevaRespuesta(): Evento[] {
    const l = this.frase(2, true);
    if (!this.seMueve || l.length < 3 || this.rnd() >= 0.6) return l;
    const v = this.vecinas(this.zz);
    return v.length ? this.viaja(l, this.pick(v), 2, true) : l;
  }

  /* ---------- solo entero ---------- */

  /** Notas entre los trastes a y b, cuerdas s1 a s2, hasta la nota mx (box). */
  caja(a: number, b: number, s1: number, s2: number, mx = 99): NotaMastil[] {
    return porAltura(
      this.mapn.filter(
        (n) =>
          n.f >= a &&
          n.f <= b &&
          n.s >= s1 &&
          n.s <= s2 &&
          n.m > piso(b) &&
          n.m <= mx,
      ),
    );
  }

  /** Tres a cinco notas alrededor de una fundamental, en las cuerdas del medio. */
  nido(a: number, b: number, x = 0): NotaMastil[] {
    let Q: NotaMastil[] = [];
    let bs = 1e9;
    for (const t of this.mapn.filter(
      (n) =>
        n.m % 12 == this.tonica && n.f >= a && n.f <= b && n.s > 2 && n.s < 5,
    ))
      for (
        let u = Math.max(a, t.f - 3);
        u <= t.f && u + 3 <= Math.max(b, u);
        u++
      ) {
        const P = porAltura(
          this.mapn.filter(
            (n) =>
              n.f >= u &&
              n.f <= u + 3 &&
              n.s > 2 &&
              n.s < 5 &&
              Math.abs(n.m - t.m) < 8 + x &&
              this.vale(n.m, acorde(this.casa())),
          ),
        );
        const w =
          Math.abs(P.length - 4 - x) * 2 +
          Math.abs(u - 5) * 0.6 +
          Math.abs(t.s - 3.5) * 0.1;
        if (P.length > 2 && w < bs) {
          bs = w;
          Q = P;
        }
      }
    return Q.length ? Q : this.caja(a, b, 2, 4);
  }

  /** ¿Hay en P una nota de reposo para cada acorde de la canción? */
  private llega = (P: NotaMastil[]) =>
    P.length > 2 &&
    this.S.song.c.every((c) =>
      P.some((n) => kind(n.m, acorde(c)) == "r" && this.vale(n.m, acorde(c))),
    );

  /** Notas de la sección i del solo (vuelta j); si alguna no alcanza, se abre (secP). */
  notasDeSeccion(i: number, j: number): NotaMastil[] {
    const abre = (...l: NotaMastil[][]) =>
      l.find(this.llega) || l[l.length - 1];
    const tr = this.tr;
    if (this.todas)
      return [
        () => abre(this.nido(3, 9), this.nido(3, 9, 2), this.caja(5, 8, 2, 4)),
        () =>
          j || !this.S.len ? this.caja(7, 10, 2, 4) : this.caja(5, 8, 2, 4),
        () =>
          abre(
            this.caja(tr.sub[0], tr.sub[1], 1, 3, tr.c1),
            this.caja(tr.sub[0], tr.sub[1], 1, 3, tr.c2),
            this.caja(tr.sub[0], tr.sub[1], 1, 4, tr.c2),
          ),
        () => this.caja(tr.cli[0], tr.cli[1], 1, 3),
        () =>
          abre(this.nido(3, 9, 1), this.nido(3, 9, 3), this.caja(5, 8, 2, 4)),
      ][i]();
    // con zonas elegidas, cada parte usa un tramo seguido de ellas: arranca y
    // cierra en el más grave y sube hasta el más agudo, sin pisar las que no se eligieron
    const T = this.tramos;
    const n = T.length;
    const [a, b] = T[[0, n > 2 ? 1 : 0, n > 2 ? n - 2 : n - 1, n - 1, 0][i]];
    const Q = this.caja(a, b, 1, 4);
    const top = Q[Q.length - 1].m;
    return [
      () => abre(this.nido(a, b), this.caja(a, b, 3, 4), this.caja(a, b, 2, 4)),
      () => abre(this.caja(a, b, 2, 4), Q),
      () => abre(this.caja(a, b, 1, 3, top - 1), Q.slice(0, -1)),
      () => abre(this.caja(a, b, 1, 2), Q),
      () =>
        abre(this.nido(a, b, 1), this.caja(a, b, 3, 4), this.caja(a, b, 2, 4)),
    ][i]();
  }

  /** Mismo ritmo y mismo dibujo que la idea, corrido dentro de otra zona (vary). */
  varia(
    l: Evento[],
    P: NotaMastil[],
    up: number,
    off: number,
    close: boolean,
  ): Evento[] {
    const g = (m: NotaMidi) => this.lad.indexOf(m);
    const o = l.map((e) => g(e.n.m));
    const pi = P.map((n) => g(n.m));
    const lo = pi[0];
    const hi = pi[pi.length - 1];
    let sh = up;
    let bs = 1e9;
    for (let q = -9; q < 13; q++) {
      const x =
        o.reduce((a, v) => a + Math.max(0, lo - v - q, v + q - hi), 0) * 4 +
        Math.abs(q - up);
      if (x < bs) {
        bs = x;
        sh = q;
      }
    }
    const a: Evento[] = l.map((e, k) => {
      const w = o[k] + sh;
      let i = 0;
      pi.forEach((v, x) => {
        if (Math.abs(v - w) < Math.abs(pi[i] - w)) i = x;
      });
      return { ...e, ok: 0, go: 0, t: "", x: "", P, n: P[i] };
    });
    a.forEach((e, k) => {
      const c = this.acordeEn(off + (e.b >> 4));
      const i = P.indexOf(e.n);
      if (k < a.length - 1) {
        if (e.d > 3 && kind(e.n.m, c) == "t") e.n = P[i ? i - 1 : 1];
        return;
      }
      e.n = this.final(P, a[k - 1].n.m, c, close);
    });
    return this.encaja(this.adorna(a, off, close), off);
  }

  /** Parte algunas notas largas en dos, con una vecina (embel). */
  embellece(l: Evento[]): Evento[] {
    if (this.S.df.n < 3) return l;
    return l.flatMap((e, k) => {
      if (k == l.length - 1 || e.d < 4 || this.rnd() > 0.65) return [e];
      const Q = e.P;
      const i = Q.indexOf(e.n);
      const h = e.d / 2;
      return [
        { ...e, d: h },
        {
          ...e,
          b: e.b + h,
          d: h,
          n: Q[clamp(i + this.pick([-1, 1]), 0, Q.length - 1)],
        },
      ];
    });
  }

  /**
   * Arma un solo entero: arranque, desarrollo, subida, clímax y cierre, todo a
   * partir de una misma idea (compose).
   */
  componerSolo(): VueltaSolo[] {
    const S = this.S;
    this.tr = TREPADAS[this.ultimoTraste > 14 && this.rnd() < 0.65 ? 1 : 0];
    const tr = this.tr;
    const Q = S.df;
    const n0 = NOTAS_POR_NIVEL[Q.n];
    const Z0 = this.notasDeSeccion(0, 0);
    let nb = 0;
    const id = this.conVentana(0, () =>
      this.frase(0, false, {
        P: Z0,
        RH:
          Q.n < 3 && Q.f == 1
            ? R1
            : ritmos(
                this.azar,
                Math.min(8, NOTAS_POR_NIVEL[Math.max(1, Q.n - 1)]),
                Q.f,
              ),
      }),
    );
    const SO: VueltaSolo[] = [];
    const U =
      Q.n == 2 && Q.f == 1
        ? R3
        : ritmos(this.azar, Math.min(17, n0 + (Q.n > 1 ? 3 : 1)), Q.f, 24);
    const T4 =
      Q.n < 3
        ? R4
        : [
            ...R4,
            ...ritmos(this.azar, Math.max(5, n0 - 2), Q.f, 12),
            ...ritmos(this.azar, Math.max(5, n0 - 2), Q.f, 12),
          ];
    const F = this.todas;
    VUELTAS_POR_SECCION[S.len].forEach((n, sec) => {
      for (let j = 0; j < n; j++) {
        const bo = md(nb++ * 4, this.compases);
        this.conVentana(bo, () => {
          let call: Evento[];
          let ans: Evento[];
          const P = this.notasDeSeccion(sec, j);
          let V = P;
          if (sec == 0) {
            call = j ? this.varia(id, P, 0, 0, false) : id;
            ans = this.varia(id, P, 0, 2, true);
          } else if (sec == 1) {
            const P1 = F && !S.len ? this.caja(5, 8, 2, 4) : P;
            if (P1 != P) V = this.caja(5, 10, 2, 4);
            call = this.varia(this.embellece(id), P1, 1 + j, 0, false);
            ans = this.varia(this.embellece(id), P, 1 + j, 2, true);
          } else if (sec == 2) {
            const st = [-1, -1, 1, 1, 1, 1, 2];
            call = this.frase(0, false, { P, RH: U, st, hi: 1 });
            ans = this.frase(2, false, { P, RH: U, st, hi: F ? 0 : 2 });
            if (F) {
              const a = this.viaja(ans, tr.tz, 2, false);
              if (Math.max(...a.map((e) => e.m)) < tr.c2) ans = a;
              V = this.caja(tr.v[0], tr.v[1], 1, 5, tr.c1);
            }
          } else if (sec == 3) {
            const top = P[P.length - 1].m - (F ? 2 : 0);
            let k = 0;
            do call = this.frase(0, false, { P, RH: T4, hi: 5 });
            while (++k < 40 && Math.max(...call.map((e) => e.m)) < top);
            if (Math.max(...call.map((e) => e.m)) < top) {
              const e = call.reduce((a, b) => (b.d > a.d ? b : a));
              const c = this.acordeEn(e.b >> 4);
              const q = call.indexOf(e);
              e.n =
                [...P]
                  .reverse()
                  .find((n) => kind(n.m, c) != "t" && this.vale(n.m, c)) || e.n;
              e.ok = 0;
              if (call[q + 1]) call[q + 1].ok = 0;
              this.adorna(call, 0, false);
            }
            ans = this.frase(2, true, { P, RH: j == n - 1 ? T4 : U, hi: 4 });
          } else {
            call = this.varia(id, P, 0, 0, false);
            ans = this.varia(id, P, 0, 2, true);
            const z = ans[ans.length - 1];
            const pv = ans[ans.length - 2].n.m;
            const L = porAltura(
              this.mapn.filter(
                (n) =>
                  n.m % 12 == this.tonica &&
                  n.m > 54 &&
                  P.some((q) => Math.abs(q.f - n.f) < 4) &&
                  !this.enHueco(n.f) &&
                  this.vale(n.m, this.acordeEn(3)) &&
                  kind(n.m, this.acordeEn(3)) != "t",
              ),
            );
            z.n =
              L.sort((a, b) => Math.abs(a.m - pv) - Math.abs(b.m - pv))[0] ||
              z.n;
            z.m = z.n.m;
            z.t = "";
            z.x = S.tec.v && S.df.t && z.n.f ? "v" : "";
            z.d = 32 - z.b;
          }
          SO.push({ sec, j, call, ans, P: V, bo });
        });
      }
    });
    return SO;
  }
}
