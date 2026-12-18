/*
 * Esquemas (Zod) para leer tomas guardadas: lo que no cumple se descarta en
 * vez de romper la app. Las notas salen ordenadas como las usa el resto.
 */
import * as z from "zod";

import { GENEROS } from "../datos/generos";
import type { Tema } from "../datos/temas";
import type { GeneroId } from "../datos/tipos";
import { CALIDADES, MODOS } from "../teoria/datos";
import type { ModoId } from "../teoria/tipos";
import { ordenarNotas } from "./conversion";
import {
  MAX_COMPASES,
  MAX_TRASTE,
  SEMICORCHEAS_POR_COMPAS,
  type NotaToma,
  type Toma,
} from "./tipos";

const esGenero = (g: unknown): g is GeneroId =>
  typeof g == "string" && Object.hasOwn(GENEROS, g);
const esModo = (m: unknown): m is ModoId =>
  typeof m == "string" && Object.hasOwn(MODOS, m);
/** Un acorde se guarda como "fundamental:calidad" (por ejemplo "9:m"). */
const esAcorde = (c: string) => {
  const q = c.split(":")[1];
  return !!q && Object.hasOwn(CALIDADES, q);
};

export const esquemaTema: z.ZodType<Tema> = z.object({
  n: z.string(),
  g: z.custom<GeneroId>(esGenero),
  k: z.object({
    r: z.int().min(0).max(11),
    mo: z.custom<ModoId>(esModo),
  }),
  a: z.union([z.literal(0), z.literal(1)]),
  c: z.array(z.string().refine(esAcorde)).min(1),
  v: z.array(z.number()),
  bpm: z.number().positive(),
  p: z.string().nullable(),
  rf: z.unknown(),
  id: z.string(),
  t: z.string().optional(),
});

export const esquemaNota: z.ZodType<NotaToma> = z
  .object({
    b: z.int().min(0),
    d: z.int().min(1),
    s: z.int().min(1).max(6),
    f: z.int().min(0).max(MAX_TRASTE),
    t: z.enum(["", "h", "p", "s"]),
    x: z.enum(["", "b", "v"]),
    sube: z.int().min(1).max(3).optional(),
    pm: z.boolean().optional(),
    mu: z.boolean().optional(),
    de: z.enum(["yo", "pagina"]),
  })
  .refine((n) => n.sube == null || n.x == "b", {
    error: "Solo un bend dice cuánto sube.",
  });

export const esquemaToma: z.ZodType<Toma> = z
  .object({
    id: z.string().min(1),
    n: z.string(),
    creada: z.number(),
    bpm: z.number().positive(),
    acomp: z.enum(["banda", "clic"]),
    cancion: esquemaTema,
    desde: z.int().min(0),
    compases: z.int().min(1).max(MAX_COMPASES),
    notas: z.array(esquemaNota),
  })
  .refine((t) => t.desde < t.cancion.c.length, {
    error: "La toma empieza en un compás que la canción no tiene.",
  })
  .refine(
    (t) =>
      t.notas.every((n) => n.b + n.d <= t.compases * SEMICORCHEAS_POR_COMPAS),
    { error: "Hay notas después del final de la toma." },
  )
  .transform((t) => ({ ...t, notas: ordenarNotas(t.notas) }));

/** Lee una toma; si no se entiende, null. */
export function leerToma(x: unknown): Toma | null {
  const r = esquemaToma.safeParse(x);
  return r.success ? r.data : null;
}
