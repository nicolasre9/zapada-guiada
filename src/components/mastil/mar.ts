/*
 * El mástil como un mar: el agua sube donde hay tensión y baja donde hay
 * reposo, y cada nota tocada levanta una ola. Arriba hay un cielo que se
 * aclara con las frases que van cerrando, y en la costa se prenden luces.
 */
import type { Toque } from "./enlaces";
import {
  dibujarToques,
  enlacesClasicos,
  enlacesRenovados,
  vibracion,
  type DatosEnlaces,
} from "./dibujo";
import { resoluciones, type NotaVisible } from "./enlaces";
import {
  VARIANTES,
  alturaDeLaPrimera,
  proyectar,
  uDeTraste,
  zDeCuerda,
  type Punto,
  type VarianteId,
  type Vista,
} from "./geometria";
import type { Efectos, EstiloEnlaces } from "./tipos";

/** Cuerda y traste de una nota de TODAS_LAS_NOTAS a partir de su índice. */
export const cuerdaYTraste = (i: number) => ({
  s: Math.floor(i / 18) + 1,
  f: i % 18,
});
const indice = (s: number, f: number) => (s - 1) * 18 + f;

/** Cuánto sube el agua bajo cada función. */
const ALTURA = { t: 21, r: -10, c: 0 } as const;
/** Puntos por fila de la superficie, de u = -0.4 a u = 1.4. */
const MU = 300;
const MARCAS = [3, 5, 7, 9, 12, 15, 17];
const PUNTOS_MARCA: [number, number][] = [
  [3, 0.5],
  [5, 0.5],
  [7, 0.5],
  [9, 0.5],
  [12, 0.3],
  [12, 0.7],
  [15, 0.5],
  [17, 0.5],
];

/**
 * La superficie del mar bajo el mástil. Las alturas se acercan de a poco a
 * las del acorde que suena, para que el cambio de acorde se vea como una
 * marea.
 */
export class Superficie {
  private alto = new Map<number, number>();
  private filas: Float32Array[] = [];
  private primer = 0;
  private nf = 1;

  actualizar(
    notas: readonly NotaVisible[],
    v: Vista,
    dt: number,
    inmediato = false,
  ) {
    const paso = inmediato ? 1 : Math.min(1, dt * 2.4);
    const meta = new Map<number, number>();
    for (const n of notas)
      if (!n.fantasma && !n.fuera) meta.set(n.i, ALTURA[n.tipo]);
    for (const i of new Set([...this.alto.keys(), ...meta.keys()])) {
      const h = this.alto.get(i) ?? 0;
      const g = meta.get(i) ?? 0;
      const nh = h + (g - h) * paso;
      if (!meta.has(i) && Math.abs(nh) < 0.01) this.alto.delete(i);
      else this.alto.set(i, nh);
    }
    this.primer = v.primerTraste;
    this.nf = v.ultimoTraste - v.primerTraste + 1;
    const ancho = 0.4 / this.nf;
    this.filas = [0, 1, 2, 3, 4, 5].map((r) => {
      const o = new Float32Array(MU + 2);
      for (let f = v.primerTraste; f <= v.ultimoTraste; f++) {
        const h = this.alto.get(indice(6 - r, f));
        if (!h || Math.abs(h) < 0.05) continue;
        const u = uDeTraste(f, v);
        const a = Math.floor(((u - 3 * ancho + 0.4) / 1.8) * MU);
        const b = Math.ceil(((u + 3 * ancho + 0.4) / 1.8) * MU);
        for (let j = Math.max(0, a); j <= Math.min(MU + 1, b); j++) {
          const d = ((j / MU) * 1.8 - 0.4 - u) / ancho;
          o[j] += h * Math.exp(-d * d);
        }
      }
      return o;
    });
  }

  /** Altura del fondo (sin olas) en (u, z). */
  fondo(u: number, z: number) {
    if (!this.filas.length) return 0;
    const q = Math.min(5, Math.max(0, z * 5));
    const a = Math.floor(q);
    const f = q - a;
    const i = Math.min(MU - 0.01, Math.max(0, ((u + 0.4) / 1.8) * MU));
    const j = Math.floor(i);
    const g = i - j;
    const fila = (r: number) => {
      const A = this.filas[Math.min(5, r)];
      return A[j] + (A[j + 1] - A[j]) * g;
    };
    const s = f * f * (3 - 2 * f);
    return fila(a) * (1 - s) + fila(a + 1) * s;
  }

  /**
   * Altura del agua en (u, z): oleaje suave, el fondo y una ola que sale de
   * cada nota tocada.
   */
  altura(
    u: number,
    z: number,
    t: number,
    ahora: number,
    olas: readonly Toque[],
    alto: number,
  ) {
    let h = Math.sin(u * 7 + t * 0.6 + z * 4) * 1.7;
    for (const w of olas) {
      const g = ahora - w.t;
      if (g < 0 || g > 4.5) continue;
      const n = cuerdaYTraste(w.i);
      const dx = (u - (n.f - this.primer + 0.5) / this.nf) * 1.5;
      const dz = (z - zDeCuerda(n.s)) * 0.8;
      const q = Math.sqrt(dx * dx + dz * dz) - g * 0.24;
      h +=
        Math.exp(-q * q * 300) *
        Math.exp(-g * 0.9) *
        (w.tipo == "t" ? 11 * Math.cos(q * 90) : w.tipo == "c" ? 10 : 8);
    }
    return h + this.fondo(u, z) * Math.min(1, alto / 620);
  }
}

const mezcla = (p: number[], q: number[], u: number) =>
  "rgb(" + p.map((v, i) => Math.round(v + (q[i] - v) * u)).join(",") + ")";

const COLOR_LUZ = { r: "#fbe3c0", c: "#a9d0d0", t: "#f0826a" } as const;

/** Cuánto amaneció (0 a 1) con `n` luces en la costa: cada frase aclara. */
export const amanecerDe = (n: number) => Math.min(1, 0.22 + n * 0.02);

export interface Escena {
  vista: Vista;
  variante: VarianteId;
  notas: readonly NotaVisible[];
  toques: readonly Toque[];
  sugeridas: readonly number[];
  efectos: Efectos;
  enlaces: EstiloEnlaces;
  /** Luces de la costa: una letra por frase terminada. */
  luces: string;
  /** 0 de noche, 1 amanecer pleno. */
  amanecer: number;
  /** Zona clara: trastes desde y hasta (con medios trastes). */
  zona: { desde: number; hasta: number } | null;
  soloAgua: boolean;
  /** Radio de un disco a escala 1. */
  radio: number;
  superficie: Superficie;
  /** Reloj de la página (s) y tiempo de la animación del oleaje. */
  ahora: number;
  t: number;
  quieto: boolean;
}

/**
 * Dibuja la escena entera y devuelve dónde quedó cada nota (para mover los
 * discos, que son botones encima del lienzo).
 */
export function dibujarEscena(
  x: CanvasRenderingContext2D,
  e: Escena,
): Map<number, Punto> {
  const v = e.vista;
  const { ancho: W, alto: H } = v;
  const pos = new Map<number, Punto>();
  const a = e.amanecer;
  // el horizonte acompaña a la 1ª cuerda si la cabecera la empuja abajo
  const hy = e.soloAgua
    ? H * 0.74
    : H * 0.265 + alturaDeLaPrimera(v) - alturaDeLaPrimera({ ...v, techo: 0 });

  // cielo, sol y costa
  const cielo = x.createLinearGradient(0, 0, 0, hy);
  cielo.addColorStop(0, mezcla([24, 40, 44], [62, 86, 92], a));
  cielo.addColorStop(1, mezcla([70, 88, 88], [226, 164, 128], a));
  x.fillStyle = cielo;
  x.fillRect(0, 0, W, hy + 2);
  x.fillStyle = mezcla([170, 160, 140], [250, 222, 188], a);
  x.beginPath();
  x.arc(W * 0.5, hy + 30 - a * 60, 30, 0, 7);
  x.fill();
  x.fillStyle = mezcla([40, 58, 60], [120, 104, 98], a);
  x.beginPath();
  x.moveTo(0, hy + 2);
  x.lineTo(0, hy - 12);
  x.bezierCurveTo(W * 0.1, hy - 34, W * 0.2, hy - 26, W * 0.27, hy - 11);
  x.bezierCurveTo(W * 0.32, hy - 4, W * 0.36, hy - 3, W * 0.4, hy + 2);
  x.fill();
  [...e.luces].reverse().forEach((k, i) => {
    x.fillStyle = COLOR_LUZ[k as keyof typeof COLOR_LUZ] ?? COLOR_LUZ.r;
    x.globalAlpha = 0.75 + 0.25 * Math.sin(e.t * 1.3 + i);
    x.beginPath();
    x.arc(
      W * (0.02 + ((i * 0.618) % 1) * 0.33),
      // pegadas al agua: más arriba caerían detrás del acorde de la cabecera
      hy - 3 - ((i * 7) % 10) * 0.5,
      2.3,
      0,
      7,
    );
    x.fill();
  });
  x.globalAlpha = 1;

  // agua
  const agua = x.createLinearGradient(0, hy, 0, H * 0.9);
  agua.addColorStop(0, mezcla([30, 60, 62], [70, 92, 92], a * 0.6));
  agua.addColorStop(1, "#132628");
  x.fillStyle = agua;
  x.fillRect(0, hy, W, H - hy);
  if (e.soloAgua) return pos;

  const nf = v.ultimoTraste - v.primerTraste + 1;
  const U = (f: number) => uDeTraste(f, v);
  const olas = e.quieto ? [] : e.toques.slice(-9);
  const en = (u: number, z: number): Punto => {
    const p = proyectar(u, z, v);
    return { ...p, y: p.y - e.superficie.altura(u, z, e.t, e.ahora, olas, H) };
  };
  const linea = (
    z: number,
    color: string,
    alfa: number,
    grosor: number,
    edades: number[] = [],
  ) => {
    x.beginPath();
    const N = grosor > 1 ? nf * 13 : 110;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 1.3 - 0.15;
      const p = en(u, z);
      for (const g of edades) p.y += vibracion(u, g, p.escala);
      if (i) x.lineTo(p.x, p.y);
      else x.moveTo(p.x, p.y);
    }
    x.strokeStyle = color;
    x.globalAlpha = alfa;
    x.lineWidth = grosor;
    x.stroke();
  };

  for (let r = 0; r < 5; r++)
    for (const q of [0.33, 0.67]) linea((r + q) / 5, "#8fb3b1", 0.13, 1);

  // zona clara
  const lo = e.zona?.desde ?? -99;
  const hi = e.zona?.hasta ?? -99;
  if (e.zona) {
    x.globalAlpha = 0.1;
    x.fillStyle = "#f7dfc2";
    x.beginPath();
    (
      [
        [lo, -0.07],
        [hi, -0.07],
        [hi, 1.07],
        [lo, 1.07],
      ] as const
    ).forEach(([f, z], i) => {
      const p = proyectar(U(f), z, v);
      if (i) x.lineTo(p.x, p.y);
      else x.moveTo(p.x, p.y);
    });
    x.fill();
  }

  // trastes
  for (let f = Math.max(0, v.primerTraste - 1); f <= v.ultimoTraste; f++) {
    x.beginPath();
    for (let i = 0; i <= 20; i++) {
      const p = en(U(f + 0.5), i / 20);
      if (i) x.lineTo(p.x, p.y);
      else x.moveTo(p.x, p.y);
    }
    x.strokeStyle = "#c9dcda";
    x.globalAlpha = f ? (f > lo - 0.7 && f < hi + 0.2 ? 0.42 : 0.2) : 0.85;
    x.lineWidth = f ? 1.4 : 6;
    x.stroke();
  }
  x.fillStyle = "#c9dcda";
  for (const [f, z] of PUNTOS_MARCA) {
    if (f < v.primerTraste || f > v.ultimoTraste) continue;
    const p = en(U(f), z);
    x.globalAlpha = 0.34;
    x.beginPath();
    x.ellipse(p.x, p.y, 7, 4, 0, 0, 7);
    x.fill();
  }

  // cuerdas, que vibran al tocarlas
  const vibra = e.efectos.onda && !e.quieto;
  for (let s = 1; s < 7; s++) {
    const z = zDeCuerda(s);
    const edades = vibra
      ? e.toques
          .filter((k) => e.ahora - k.t < 1.6 && cuerdaYTraste(k.i).s == s)
          .map((k) => e.ahora - k.t)
      : [];
    linea(
      z,
      "#f4efe4",
      0.82,
      (1 + s * 0.42) * proyectar(0.5, z, v).escala,
      edades,
    );
  }
  x.globalAlpha = 1;

  // números de traste, una sola regla abajo: con la perspectiva, una segunda
  // arriba no queda alineada con esta y obliga a leer en diagonal
  x.textAlign = "center";
  for (let f = v.primerTraste; f <= v.ultimoTraste; f++) {
    const on = f > lo && f < hi;
    const marca = MARCAS.includes(f);
    x.font = `${on || marca ? 700 : 500} ${on ? 18 : 15}px ${letra()}`;
    x.fillStyle = on ? "#f7dfc2" : marca ? "#d5e2e0" : "#9db3b1";
    const p = proyectar(U(f), 0, v);
    x.fillText(String(f), p.x, p.y + H * 0.095);
  }

  for (const n of e.notas) pos.set(n.i, en(U(n.f), zDeCuerda(n.s)));
  const P = (i: number) => pos.get(i) ?? null;

  dibujarToques(x, {
    toques: e.toques,
    pos: P,
    t: e.ahora,
    acostado: VARIANTES[e.variante].acostado,
    onda: vibra,
    brillo: e.efectos.brillo && !e.quieto,
  });
  const datos: DatosEnlaces = {
    resoluciones: resoluciones(e.notas, v.primerTraste),
    toques: e.toques,
    sugeridas: e.sugeridas,
    pos: P,
    radio: e.radio,
    t: e.ahora,
    quieto: e.quieto,
  };
  if (e.enlaces == "clasicos") enlacesClasicos(x, datos);
  else enlacesRenovados(x, datos);
  return pos;
}

/** Hacia dónde se va corriendo la zona clara cuando sigue a la última nota. */
export const zonaQueSigue = (centro: number, v: Vista) => ({
  desde: Math.max(v.primerTraste - 0.5, centro - 2.5),
  hasta: Math.min(v.ultimoTraste + 0.5, centro + 2.5),
});

/** Escala de los discos según el lugar disponible (como en la app original). */
export function escalaDeDiscos(v: Vista) {
  const nf = v.ultimoTraste - v.primerTraste + 1;
  const z = Math.min(
    (v.alto * 0.098) / 46,
    (v.ancho * 0.86) / nf / (nf > 10 ? 54 : 69),
  );
  return Math.min(1.12, Math.max(0.72, z));
}

/**
 * La fuente del texto para el canvas, que no entiende variables de CSS: la
 * familia que next/font declara en --font-figtree (ver src/app/fuentes.ts).
 */
let familia: string | undefined;
export function letra() {
  if (familia === undefined && typeof document != "undefined")
    familia = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-figtree")
      .trim();
  return `${familia || "Figtree"}, system-ui, sans-serif`;
}
