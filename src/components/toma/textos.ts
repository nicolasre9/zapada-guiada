/* Los textos de las tomas que se repiten: sin guardar y en la abierta. */
import type { Toma } from "@/core";

const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n == 1 ? uno : varios}`;

/** "12 notas · 4 compases · 90 bpm · con clic". */
export const detalleDeToma = (t: Toma) =>
  [
    plural(t.notas.length, "nota", "notas"),
    plural(t.compases, "compás", "compases"),
    `${Math.round(t.bpm)} bpm`,
    t.acomp == "clic" ? "con clic" : "con la banda",
  ].join(" · ");
