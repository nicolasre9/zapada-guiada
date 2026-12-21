/*
 * Cómo se nombra lo que hay en una toma: la nota, dónde cae y cuánto dura.
 * Lo usan el editor y lo que se le lee a quien no ve la tablatura.
 */
import { notacionDe } from "../teoria/notas";
import type { Sistema } from "../teoria/tipos";
import { alturaDe } from "./conversion";
import { SEMICORCHEAS_POR_COMPAS, type NotaToma, type Toma } from "./tipos";

/** "3ª cuerda". */
export const cuerdaDe = (s: number) => `${s}ª cuerda`;

/**
 * Lo que se tocó, en números: "3 notas en 2 compases". Los compases van de la
 * primera nota a la última, sin los que quedaron vacíos antes o después.
 */
export function enNumeros({ notas }: Pick<Toma, "notas">) {
  const de = notas.map((n) => Math.floor(n.b / SEMICORCHEAS_POR_COMPAS));
  const k = de.length ? Math.max(...de) - Math.min(...de) + 1 : 0;
  const cuantas = `${notas.length} ${notas.length == 1 ? "nota" : "notas"}`;
  return k ? `${cuantas} en ${k} ${k == 1 ? "compás" : "compases"}` : cuantas;
}

const FRACCION = ["", " y ¼", " y ½", " y ¾"];

/** Dónde cae la semicorchea b: "compás 2, tiempo 3 y ½". */
export function lugarEnLaToma(b: number) {
  const k = Math.floor(b / SEMICORCHEAS_POR_COMPAS);
  const q = b - k * SEMICORCHEAS_POR_COMPAS;
  return `compás ${k + 1}, tiempo ${Math.floor(q / 4) + 1}${FRACCION[q % 4]}`;
}

/** Las duraciones con nombre, en semicorcheas. */
const DURACIONES: Record<number, string> = {
  1: "semicorchea",
  2: "corchea",
  3: "corchea con puntillo",
  4: "negra",
  6: "negra con puntillo",
  8: "blanca",
  12: "blanca con puntillo",
  16: "redonda",
};

/** Las duraciones con nombre, de menor a mayor (los pasos de + y −). */
export const PASOS_DE_DURACION = Object.keys(DURACIONES).map(Number);

/** "negra", "corchea con puntillo" o "5 semicorcheas". */
export const nombreDeDuracion = (d: number) =>
  DURACIONES[d] ?? `${d} semicorcheas`;

/** La duración con nombre que sigue (dir 1) o la anterior (dir -1), o null. */
export function duracionVecina(d: number, dir: 1 | -1) {
  const l = dir > 0 ? PASOS_DE_DURACION : [...PASOS_DE_DURACION].reverse();
  return l.find((x) => (dir > 0 ? x > d : x < d)) ?? null;
}

/** El nombre de la nota en el tono de la canción de la toma: "Mi", "Sib". */
export const nombreDeNota = (
  t: Pick<Toma, "cancion">,
  n: NotaToma,
  sistema: Sistema,
) => notacionDe(t.cancion.k, sistema).notas[alturaDe(n.s, n.f) % 12];

/** "a", "a y b", "a, b y c". */
const enLista = (l: string[]) =>
  l.length < 2
    ? l.join("")
    : `${l.slice(0, -1).join(", ")} y ${l[l.length - 1]}`;

const LLEGADAS = { h: "hammer-on", p: "pull-off", s: "slide" } as const;
const BENDS: Record<number, string> = {
  1: "bend de medio tono",
  2: "bend de un tono",
  3: "bend de un tono y medio",
};

/**
 * Todo lo de una nota, en palabras: "Mi, 3ª cuerda, traste 9, negra, con
 * hammer-on y vibrato. Compás 2, tiempo 3."
 */
export function describirNota(
  t: Pick<Toma, "cancion">,
  n: NotaToma,
  sistema: Sistema,
) {
  const tecnicas = [
    n.t && LLEGADAS[n.t],
    n.x == "b" && BENDS[n.sube ?? 2],
    n.x == "v" && "vibrato",
    n.pm && "palm mute",
  ].filter((x): x is string => !!x);
  const que = n.mu
    ? `Muda, ${cuerdaDe(n.s)}`
    : `${nombreDeNota(t, n, sistema)}, ${cuerdaDe(n.s)}, traste ${n.f}`;
  const con = tecnicas.length ? `, con ${enLista(tecnicas)}` : "";
  const lugar = lugarEnLaToma(n.b);
  return `${que}, ${nombreDeDuracion(n.d)}${con}. ${lugar[0].toUpperCase()}${lugar.slice(1)}.`;
}
