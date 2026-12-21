/*
 * Qué muestran el mástil y la tablatura: las notas del mapa sobre el acorde
 * que suena (con su función, la que suena, las de reposo del acorde que
 * viene, las fantasma a las que resuelve cada tensión) y la frase en la
 * tablatura. Portado de la app original; lo dibujan los componentes de React.
 */
import type { NotaDelMastil } from "@/components/mastil/tipos";
import type { NotaVisible } from "@/components/mastil/enlaces";
import type { NotaTab } from "@/estado/tablatura";
import {
  dedoDe,
  iv,
  kind,
  type Acorde,
  type Evento,
  type NotaMastil,
} from "@/core";

import { GRADOS, TIPO, traste } from "./textos";

export type Etiqueta = "nota" | "traste" | "grado" | "dedo";

export interface DatosDelMastil {
  acorde: Acorde;
  /** El acorde que viene, si ya se acerca el cambio (para marcar sus reposos). */
  siguiente: Acorde | null;
  /** Las notas del mapa sobre el acorde. */
  mapa: readonly NotaMastil[];
  /** Todas las notas del mástil (TODAS_LAS_NOTAS). */
  todas: readonly NotaMastil[];
  primerTraste: number;
  /** La nota que suena (índice) o -1; la que se acaba de tocar, o null. */
  suena: number;
  tocada: number | null;
  etiqueta: Etiqueta;
  /** En qué traste está el índice: de ahí sale el dedo de cada nota. */
  mano: number;
  /** Nombres de las notas en el tono que suena. */
  nombres: readonly string[];
  /** En el solo, las notas de la parte que suena: las demás, tenues. */
  zonaDelSolo: ReadonlySet<number> | null;
  /** La última nota tocada: lo que queda lejos se ve tenue. */
  ultima: { f: number } | null;
}

/**
 * Las notas del mástil y las visibles (con las fantasma), que son las que se
 * le pasan a las sugerencias de enlaces.
 */
export function escenaDelMastil(d: DatosDelMastil): {
  notas: NotaDelMastil[];
  visibles: NotaVisible[];
} {
  const c = d.acorde;
  const enMapa = new Set(d.mapa.map((n) => n.i));
  // cada tensión resuelve un traste abajo: si esa nota no está, va fantasma
  const fantasmas = new Set<number>();
  for (const n of d.mapa)
    if (kind(n.m, c) == "t" && n.f > d.primerTraste && !enMapa.has(n.i - 1))
      fantasmas.add(n.i - 1);
  const visibles: NotaVisible[] = [
    ...d.mapa.map((n) => ({
      i: n.i,
      s: n.s,
      f: n.f,
      m: n.m,
      tipo: kind(n.m, c),
    })),
    ...[...fantasmas].map((i) => {
      const n = d.todas[i];
      return { i, s: n.s, f: n.f, m: n.m, tipo: kind(n.m, c), fantasma: true };
    }),
  ];
  const notas: NotaDelMastil[] = [];
  d.todas.forEach((n, i) => {
    const on = i == d.suena || i == d.tocada;
    const g = fantasmas.has(i);
    if (!enMapa.has(i) && !g && !on) return;
    const k = kind(n.m, c);
    const nombre = d.nombres[n.m % 12];
    const dedo = d.etiqueta == "dedo" ? dedoDe(n.f, d.mano) : null;
    const t =
      d.etiqueta == "grado"
        ? GRADOS[iv(n.m, c)]
        : d.etiqueta == "traste"
          ? n.f
          : d.etiqueta == "dedo"
            ? (dedo ?? "")
            : nombre;
    notas.push({
      i,
      s: n.s,
      f: n.f,
      m: n.m,
      tipo: k,
      fantasma: g,
      fuera: !enMapa.has(i) && !g,
      activa: on,
      proxima: !on && !!d.siguiente && kind(n.m, d.siguiente) == "r",
      tenue: d.zonaDelSolo
        ? !d.zonaDelSolo.has(i)
        : !!d.ultima && Math.abs(n.f - d.ultima.f) > 3,
      etiqueta: String(t),
      descripcion: `${nombre}, cuerda ${n.s}, ${traste(n.f)}, ${TIPO[k]}${dedo ? `, dedo ${dedo}` : ""}`,
    });
  });
  return { notas, visibles };
}

/** Lo que necesita el mástil compacto de Riffs. */
export interface DatosDelRiff {
  /** Las notas del riff que muestra la tablatura. */
  notas: readonly NotaDeFrase[];
  /** El acorde sobre el que suena cada nota (el de su compás). */
  acordeDe: (e: NotaDeFrase) => Acorde;
  /** La nota del riff que suena y la elegida en la tablatura (su id), o null. */
  sonando: NotaDeFrase | null;
  elegida: number | null;
  etiqueta: Etiqueta;
  nombres: readonly string[];
}

/** Cuántos trastes muestra como mínimo el mástil del riff. */
const TRASTES_DEL_RIFF = 5;

/**
 * El mástil de Riffs: solo las notas del riff, con su función sobre el acorde
 * de su compás, en los trastes donde cae (uno de aire a cada lado). Se
 * resaltan la que suena y la elegida en la tablatura. Una posición que se
 * repite se dibuja una vez, con la función de su primera aparición.
 */
export function escenaDelRiff(d: DatosDelRiff): {
  notas: NotaDelMastil[];
  primerTraste: number;
  ultimoTraste: number;
} {
  const tocables = d.notas.filter((e) => !e.mu);
  const f = tocables.map((e) => e.n.f);
  let desde = f.length ? Math.max(0, Math.min(...f) - 1) : 0;
  let hasta = f.length ? Math.max(...f) + 1 : TRASTES_DEL_RIFF;
  // nunca menos de cinco trastes: con menos, los discos se pisan
  while (hasta - desde + 1 < TRASTES_DEL_RIFF)
    if (desde > 0) desde--;
    else hasta++;
  const porPosicion = new Map<number, NotaDelMastil>();
  for (const e of tocables) {
    const i = (e.n.s - 1) * 18 + e.n.f;
    const on = e == d.sonando || (e.id != null && e.id == d.elegida);
    const ya = porPosicion.get(i);
    if (ya) {
      if (on) ya.activa = true;
      continue;
    }
    const c = d.acordeDe(e);
    const m = e.n.m;
    const k = kind(m, c);
    const nombre = d.nombres[m % 12];
    const t =
      d.etiqueta == "grado"
        ? GRADOS[iv(m, c)]
        : d.etiqueta == "traste" || d.etiqueta == "dedo"
          ? e.n.f
          : nombre;
    porPosicion.set(i, {
      i,
      s: e.n.s,
      f: e.n.f,
      m,
      tipo: k,
      activa: on,
      etiqueta: String(t),
      descripcion: `${nombre}, cuerda ${e.n.s}, ${traste(e.n.f)}, ${TIPO[k]}`,
    });
  }
  return {
    notas: [...porPosicion.values()],
    primerTraste: desde,
    ultimoTraste: hasta,
  };
}

/** La franja clara del solo: los trastes de la parte que suena. */
export function zonaDelSolo(notas: readonly { f: number }[]) {
  const f = notas.map((n) => n.f);
  return { desde: Math.min(...f) - 0.5, hasta: Math.max(...f) + 0.5 };
}

const LLEGADA: Record<string, string> = {
  h: "hammer-on",
  p: "pull-off",
  s: "slide",
};

/** La técnica de la nota que suena: "hammer-on + bend hasta La". */
export function tecnicaDe(
  e: { t?: string; k?: string; x?: string; m: number } | null,
  nombres: readonly string[],
) {
  if (!e) return "";
  return [
    LLEGADA[(e.k ?? e.t) as string],
    e.x == "b"
      ? "bend hasta " + nombres[e.m % 12]
      : e.x == "v"
        ? "vibrato"
        : "",
  ]
    .filter(Boolean)
    .join(" + ");
}

/** La letra de esa técnica (la llegada antes que el adorno), o "". */
export function claveDeTecnica(
  e: { t?: string; k?: string; x?: string } | null,
) {
  if (!e) return "";
  const l = (e.k ?? e.t) as string;
  return LLEGADA[l] ? l : e.x == "b" || e.x == "v" ? e.x : "";
}

/** Una nota de frase o de riff, como la dibuja la tablatura. */
export type NotaDeFrase = Pick<Evento, "b" | "d" | "n"> & {
  t?: string;
  x?: string;
  id?: number;
  mu?: number | boolean;
  pm?: number | boolean;
  pc?: number | boolean;
  q5?: number;
};

export const notasDeTablatura = (l: readonly NotaDeFrase[]): NotaTab[] =>
  l.map((e) => ({
    b: e.b,
    d: e.d,
    s: e.n.s,
    f: e.n.f,
    t: e.t || "",
    x: e.x || "",
    id: e.id,
    mu: !!e.mu,
    pm: !!e.pm,
    pc: !!e.pc,
    q5: e.q5 ?? 0,
  }));

/** El título de la tablatura según el modo y qué mitad de la vuelta suena. */
export function tituloDeTablatura(o: {
  modo: string;
  /** Suenan los compases 3 y 4 (la mitad de quien contesta). */
  segunda: boolean;
  /** Se ve la respuesta (la de la página) y no la pregunta. */
  respuesta: boolean;
  /** Riff que sigue los acordes: los dos que suenan. */
  acordesDelRiff: [string, string] | null;
  oido: boolean;
  /** En el solo, la parte que suena. */
  seccion?: string;
}) {
  if (o.modo == "riff")
    return (
      (o.segunda ? "Compases 3 y 4" : "Compases 1 y 2") +
      (o.acordesDelRiff
        ? ", sobre " + o.acordesDelRiff[0] + " y " + o.acordesDelRiff[1]
        : "")
    );
  if (o.oido) return "De oído: tablatura tapada";
  if (o.modo == "solo")
    return o.segunda && !o.respuesta
      ? "La idea, para recordarla"
      : o.seccion + (o.respuesta ? ", segunda mitad" : "");
  return o.respuesta
    ? "Una respuesta"
    : o.segunda
      ? "La pregunta, para recordarla"
      : "La frase";
}
