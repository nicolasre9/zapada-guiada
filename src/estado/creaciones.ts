/*
 * Mis creaciones: todo lo que se guardó en este navegador, en una sola
 * lista (tomas, riffs, canciones propias y frases favoritas), y la copia de
 * seguridad para llevarlo a otro navegador o recuperarlo.
 */
import type { Tema, Tono, Toma } from "@/core";

import {
  leerCanciones,
  leerFrases,
  leerRiffs,
  MAX_FRASES,
  type FraseGuardada,
  type RiffGuardado,
} from "./frases";
import { leerTomas } from "./tomas";
import type { EstadoZapada } from "./zapada";

/* ---------- la lista de todo ---------- */

export type TipoDeCreacion = "toma" | "riff" | "cancion" | "frase";

export const NOMBRE_DEL_TIPO: Record<TipoDeCreacion, string> = {
  toma: "Toma",
  riff: "Riff",
  cancion: "Canción",
  frase: "Frase",
};

/** Una fila de Mis creaciones. */
export interface Creacion {
  tipo: TipoDeCreacion;
  /** Cómo encontrarla: el id (tomas y frases) o la posición en su lista. */
  clave: string;
  nombre: string;
  /** La canción o el tono, si tiene. */
  tono?: Tono;
  bpm?: number;
  /** Cuándo se creó, si se sabe. */
  fecha?: number;
  /** Sobre qué canción (tomas, frases y riffs nuevos). */
  de?: string;
}

/**
 * Todo lo guardado, lo más nuevo primero. Lo que no tiene fecha (las
 * canciones y los riffs de antes) va al final, en su orden.
 */
export function listaDeCreaciones(
  S: Pick<EstadoZapada, "mis" | "rfs" | "frs">,
  tomas: readonly Toma[],
): Creacion[] {
  const l: Creacion[] = [
    ...tomas.map((t) => ({
      tipo: "toma" as const,
      clave: t.id,
      nombre: t.n,
      tono: t.cancion.k,
      bpm: t.bpm,
      fecha: t.creada,
      de: t.cancion.n,
    })),
    ...S.frs.map((f) => ({
      tipo: "frase" as const,
      clave: f.id,
      nombre: f.n,
      tono: f.cancion.k,
      bpm: f.bpm,
      fecha: f.creada,
      de: f.cancion.n,
    })),
    ...S.rfs.map((r: RiffGuardado, i) => ({
      tipo: "riff" as const,
      clave: String(i),
      nombre: r.n,
      fecha: r.t,
      de: r.de,
    })),
    ...S.mis.map((s, i) => ({
      tipo: "cancion" as const,
      clave: String(i),
      nombre: s.n,
      tono: s.k,
      bpm: s.bpm,
    })),
  ];
  // sort es estable: los que no tienen fecha conservan su orden
  return l.sort((a, b) => (b.fecha ?? -1) - (a.fecha ?? -1));
}

/* ---------- la copia de seguridad ---------- */

/** Versión del formato de la copia. */
const VERSION_COPIA = 1;

export interface Copia {
  app: "zapada-guiada";
  v: number;
  fecha: number;
  mis: Tema[];
  rfs: RiffGuardado[];
  frs: FraseGuardada[];
  tomas: Toma[];
}

/** Lo que va en el archivo: lo creado, sin los ajustes. */
export function copiaDeSeguridad(
  S: Pick<EstadoZapada, "mis" | "rfs" | "frs">,
  tomas: readonly Toma[],
  fecha = Date.now(),
): Copia {
  return {
    app: "zapada-guiada",
    v: VERSION_COPIA,
    fecha,
    mis: S.mis,
    rfs: S.rfs,
    frs: S.frs,
    tomas: [...tomas],
  };
}

/** El nombre del archivo: "zapada-guiada-2026-12-20.json". */
export function nombreDelArchivo(fecha = new Date()) {
  const d = (n: number) => String(n).padStart(2, "0");
  return `zapada-guiada-${fecha.getFullYear()}-${d(fecha.getMonth() + 1)}-${d(fecha.getDate())}.json`;
}

/**
 * Lee una copia. Lo que no cumple el formato se descarta de a uno; si el
 * archivo no es una copia de esta app, devuelve null.
 */
export function leerCopia(texto: string): Omit<Copia, "fecha"> | null {
  let x: unknown;
  try {
    x = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!x || typeof x != "object" || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  if (o.app != "zapada-guiada") return null;
  return {
    app: "zapada-guiada",
    v: VERSION_COPIA,
    mis: leerCanciones(o.mis),
    rfs: leerRiffs(o.rfs),
    frs: leerFrases(o.frs),
    tomas: leerTomas(JSON.stringify({ tomas: o.tomas })),
  };
}

const mismoTema = (a: Tema, b: Tema) =>
  a.n == b.n && a.c.join(" ") == b.c.join(" ");
const mismoRiff = (a: RiffGuardado, b: RiffGuardado) =>
  JSON.stringify(a.r) == JSON.stringify(b.r);

/**
 * Suma la copia a lo que ya hay, sin pisar nada: lo que ya estaba (mismo id,
 * o la misma canción o el mismo riff) no se repite. Devuelve lo nuevo y
 * cuánto se sumó de cada cosa.
 */
export function sumarCopia(
  S: Pick<EstadoZapada, "mis" | "rfs" | "frs">,
  tomas: readonly Toma[],
  c: Omit<Copia, "fecha">,
  maxTomas: number,
) {
  const mis = c.mis.filter((x) => !S.mis.some((y) => mismoTema(x, y)));
  const rfs = c.rfs
    .filter((x) => !S.rfs.some((y) => mismoRiff(x, y)))
    .map((x) => {
      // si el nombre ya está, con un número
      let n = x.n;
      for (let i = 2; S.rfs.some((y) => y.n == n); i++) n = `${x.n} ${i}`;
      return { ...x, n };
    });
  const frs = c.frs
    .filter((x) => !S.frs.some((y) => y.id == x.id))
    .slice(0, Math.max(0, MAX_FRASES - S.frs.length));
  const lugar = Math.max(0, maxTomas - tomas.length);
  const nuevas = c.tomas.filter((x) => !tomas.some((y) => y.id == x.id));
  const tms = nuevas.slice(0, lugar);
  return {
    mis: [...S.mis, ...mis],
    rfs: [...S.rfs, ...rfs],
    frs: [...frs, ...S.frs].sort((a, b) => b.creada - a.creada),
    tomas: [...tms, ...tomas].sort((a, b) => b.creada - a.creada),
    sumadas: {
      cancion: mis.length,
      riff: rfs.length,
      frase: frs.length,
      toma: tms.length,
    },
    /** Tomas que no entraron por el tope. */
    sinLugar: nuevas.length - tms.length,
  };
}
