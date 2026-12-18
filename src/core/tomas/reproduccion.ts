/*
 * Cómo suena una toma: cada púa con las notas que se le ligan (hammer-on,
 * pull-off, slide) en la misma cuerda. El motor de sonido toca cada púa de
 * una vez, como las frases de la página.
 */
import { paraSonar, type NotaParaSonar } from "./conversion";
import type { Toma } from "./tipos";

/** Una púa: dónde empieza (semicorchea de la toma) y las notas que suenan con ella. */
export interface Punteo {
  b: number;
  notas: NotaParaSonar[];
}

/**
 * Las púas de la toma, en orden. Una nota con llegada se suma a la púa de su
 * cuerda si la anterior todavía suena (y no es un bend ni una muda); si no,
 * suena con su propia púa.
 */
export function punteos(t: Pick<Toma, "notas">): Punteo[] {
  const r: Punteo[] = [];
  const porCuerda = new Map<number, Punteo>();
  for (const e of paraSonar(t)) {
    const p = porCuerda.get(e.n.s);
    const z = p?.notas[p.notas.length - 1];
    if (e.t && p && z && z.b + z.d >= e.b && z.x != "b" && !z.mu && !e.mu) {
      p.notas.push(e);
      continue;
    }
    const nuevo: Punteo = { b: e.b, notas: [e.t ? { ...e, t: "" } : e] };
    r.push(nuevo);
    porCuerda.set(e.n.s, nuevo);
  }
  return r;
}

/** Las púas agrupadas por la semicorchea en que empiezan. */
export function punteosPorSemicorchea(t: Pick<Toma, "notas">) {
  const m = new Map<number, Punteo[]>();
  for (const p of punteos(t)) {
    const l = m.get(p.b);
    if (l) l.push(p);
    else m.set(p.b, [p]);
  }
  return m;
}
