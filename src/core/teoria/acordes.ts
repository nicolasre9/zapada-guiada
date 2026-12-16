import { CALIDADES } from "./datos";
import { md } from "./notas";
import type {
  Acorde,
  AcordeId,
  CalidadId,
  ClaseDeAltura,
  NotaMidi,
  TipoDeNota,
  Tono,
} from "./tipos";

const cache = new Map<AcordeId, Acorde>();

/** Acorde a partir de su id ("9:m"). Se cachea: la misma id devuelve el mismo objeto. */
export function acorde(id: AcordeId): Acorde {
  const guardado = cache.get(id);
  if (guardado) return guardado;
  const [r0, q0] = id.split(":");
  const r = +r0;
  const q = q0 as CalidadId;
  const Q = CALIDADES[q];
  // Lleva x a la octava que empieza en lo.
  const arriba = (x: number, lo: number) => lo + md(x - lo);
  const fi = Q.t.includes(6) ? 6 : Q.t.includes(8) ? 8 : 7;
  const p = [...Q.t, ...Q.e].map((x) => arriba(r + x, 53));
  if (p.length < 4) p.push(arriba(r, 60));
  const c: Acorde = {
    id,
    r,
    q,
    t: Q.t,
    fi,
    te: Q.t.includes(4)
      ? 4
      : Q.t.includes(3)
        ? 3
        : Q.t.includes(2)
          ? 2
          : Q.t.includes(5)
            ? 5
            : 0,
    p: p.slice(0, 5),
    b: 28 + md(r - 4),
  };
  cache.set(id, c);
  return c;
}

/** Nombre del acorde en cifrado (Am, Fmaj7, ...), según la notación del tono. */
export const nombreAcorde = (c: Acorde, cifrado: readonly string[]): string =>
  cifrado[c.r] + CALIDADES[c.q].s;

/** Intervalo de la nota m sobre la fundamental del acorde. */
export const iv = (m: NotaMidi | ClaseDeAltura, c: Acorde): number =>
  md(m - c.r);

/**
 * Qué es la nota sobre el acorde:
 * reposo (nota del acorde), tensión (medio tono arriba de una de ellas) o color.
 */
export function kind(m: NotaMidi | ClaseDeAltura, c: Acorde): TipoDeNota {
  const i = iv(m, c);
  return c.t.includes(i) ? "r" : c.t.includes(md(i - 1)) ? "t" : "c";
}

/**
 * Si el acorde trae una nota que no es del tono, el mapa la suma
 * y saca la vecina que chocaría con ella (salvo en blues).
 */
export function adapta(
  set: readonly ClaseDeAltura[],
  c: Acorde,
  k: Tono,
  full: readonly ClaseDeAltura[],
): ClaseDeAltura[] {
  const s = new Set(set);
  for (const x of c.t.map((i) => md(c.r + i))) {
    if (full.includes(x)) continue;
    if (k.mo != "blues") {
      const v = [md(x - 1), md(x + 1)].filter(
        (y) =>
          s.has(y) &&
          y != k.r &&
          y != md(k.r + 7) &&
          !c.t.includes(md(y - c.r)),
      );
      if (v.length) s.delete(v[0]);
    }
    s.add(x);
  }
  return [...s];
}
