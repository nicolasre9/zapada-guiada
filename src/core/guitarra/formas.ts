import { acorde, nombreAcorde } from "../teoria/acordes";
import { CALIDADES } from "../teoria/datos";
import { md } from "../teoria/notas";
import type { AcordeId, CalidadId, ClaseDeAltura } from "../teoria/tipos";
import {
  ABIERTAS,
  ATMOSFERA,
  ATMOSFERA_ESPECIAL,
  CEJILLA_A,
  CEJILLA_E,
  X,
} from "./datos";
import type { Digitacion, Version } from "./tipos";

/** Calidades cuya cejilla no se puede tocar al aire (traste 0). */
const SIN_CEJILLA_AL_AIRE: CalidadId[] = ["a9", "m9", "j9", "9", "m6", "au"];

/** Corre una cejilla n trastes. null si alguna cuerda quedaría por debajo del traste 0. */
export function mueve([f, d]: Digitacion, n: number): Digitacion | null {
  const g = f.map((x) => (x === X ? X : x == -1.5 ? n - 1 : x + n));
  return g.some((x, i) => f[i] !== X && x < 0)
    ? null
    : [g, g.map((x, i) => (x > 0 ? d[i] : 0))];
}

const formas = new Map<AcordeId, Digitacion | null>();

/**
 * Digitación de un acorde: la posición abierta si existe y si no la cejilla
 * más grave posible (en 6ª o en 5ª). null si no hay ninguna.
 */
export function forma(id: AcordeId): Digitacion | null {
  if (formas.has(id)) return formas.get(id)!;
  const [r0, q0] = id.split(":");
  const r = +r0;
  const q = q0 as CalidadId;
  if (ABIERTAS[id]) {
    formas.set(id, ABIERTAS[id]);
    return ABIERTAS[id];
  }
  const opciones = (
    [
      CEJILLA_E[q] && ([md(r - 4), CEJILLA_E[q]] as const),
      CEJILLA_A[q] && ([md(r - 9), CEJILLA_A[q]] as const),
    ].filter(Boolean) as (readonly [number, Digitacion])[]
  )
    .map(([n, F]) => {
      let m = n;
      while (m < 14) {
        const x = mueve(F, m);
        if (x && (m > 0 || !SIN_CEJILLA_AL_AIRE.includes(q)))
          return [m, x] as const;
        m += 12;
      }
      return null;
    })
    .filter((x) => x !== null)
    .sort((a, b) => a[0] - b[0]);
  const f = opciones.length ? opciones[0][1] : null;
  formas.set(id, f);
  return f;
}

/** Error de acordes que se pueden escribir pero no tienen digitación conocida. */
export class SinDigitacion extends Error {
  constructor(readonly id: AcordeId) {
    super(`No hay digitación para el acorde ${id}`);
  }
}

/**
 * Acorde base que se toca cuando una calidad no tiene digitación en alguna
 * fundamental (por ejemplo Cmaj7#11 se toca como Cmaj7). El original fallaba
 * con estos acordes y, como la canción quedaba guardada, la app no volvía a cargar.
 */
const RESPALDO: Partial<Record<CalidadId, CalidadId>> = {
  jl: "j",
  ma9: "m",
  a9: "M",
};

/** Digitación del acorde o, si no tiene, la de su acorde base. */
export function formaORespaldo(id: AcordeId): Digitacion | null {
  const f = forma(id);
  if (f) return f;
  const c = acorde(id);
  const base = RESPALDO[c.q];
  return base ? forma(c.r + ":" + base) : null;
}

/**
 * Formas de tocar un acorde: la simple y, si hay una que no choque con el
 * tono (escala `full`), otra con más atmósfera.
 * `cifrado` son los nombres de las notas según el tono (ver notacionDe).
 */
export function versiones(
  id: AcordeId,
  full: readonly ClaseDeAltura[],
  cifrado: readonly string[],
): Version[] {
  const c = acorde(id);
  const simple = formaORespaldo(id);
  if (!simple) throw new SinDigitacion(id);
  const o: Version[] = [[nombreAcorde(c, cifrado), ...simple]];
  const cabe = (q: CalidadId) =>
    (full.length < 7 && c.q == "7" && q == "9") ||
    ([...CALIDADES[q].t, ...CALIDADES[q].e].every(
      (x) => full.includes(md(c.r + x)) || c.t.includes(x),
    ) &&
      !(
        CALIDADES[q].t.join() != c.t.join() &&
        c.t.some(
          (x) => !CALIDADES[q].t.includes(x) && !["s2", "s4"].includes(q),
        )
      ));
  const l = [ATMOSFERA_ESPECIAL[id], ...(ATMOSFERA[c.q] || [])].filter(
    Boolean,
  ) as CalidadId[];
  const q = l.find(
    (q) =>
      cabe(q) &&
      forma(c.r + ":" + q) &&
      (ABIERTAS[c.r + ":" + q] ||
        !l.some((z) => ABIERTAS[c.r + ":" + z] && cabe(z))),
  );
  if (q) {
    const v = forma(c.r + ":" + q)!;
    o.push([cifrado[c.r] + CALIDADES[q].s, ...v, c.r + ":" + q]);
  }
  return o;
}
