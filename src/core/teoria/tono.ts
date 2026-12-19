import { acorde } from "./acordes";
import { CALIDADES, MODOS, SENTIR_MAYOR, SENTIR_MENOR } from "./datos";
import { md } from "./notas";
import type { AcordeId, ModoId, Tono } from "./tipos";

/** Modos entre los que elige la detección automática (blues se decide aparte). */
const DETECTABLES: ModoId[] = [
  "menor",
  "mayor",
  "dorico",
  "mixo",
  "frigio",
  "armonica",
];

/** Cuánto va cada tónica y modo con una progresión, en orden de prueba. */
function puntajes(C: readonly ReturnType<typeof acorde>[]) {
  const l: { k: Tono; s: number }[] = [];
  for (let r = 0; r < 12; r++) {
    for (const mo of DETECTABLES) {
      const M = MODOS[mo];
      const F = M.f.map((x) => md(x + r));
      let s =
        mo == "menor" || mo == "mayor" ? 1.6 : mo == "armonica" ? -1.5 : 0;
      for (const c of C)
        for (const x of [...c.t, ...CALIDADES[c.q].e])
          s +=
            ((F.includes(md(c.r + x)) ? 1 : -2.2) *
              (c.t.includes(x) ? 1 : 0.6) *
              4) /
            Math.max(4, C.length);
      const esCasa = (c: (typeof C)[number]) =>
        c.r == r &&
        ((!c.t.includes(3) && !c.t.includes(4)) || c.t.includes(M.m ? 3 : 4));
      if (esCasa(C[0])) s += 3.2;
      if (esCasa(C[C.length - 1])) s += 2;
      s += (C.filter(esCasa).length / C.length) * 3;
      l.push({ k: { r, mo }, s });
    }
  }
  return l;
}

/**
 * Adivina el tono de una progresión. Puntúa cada tónica y modo según cuántas
 * notas de los acordes entran en la escala y si el primer y el último acorde
 * son la casa. Si casi todo es dominante, lo toma como blues.
 */
export function tonoDe(ids: readonly AcordeId[]): Tono {
  const C = ids.map(acorde);
  const dom = C.filter((c) => "79".includes(c.q)).length;
  let mejor: Tono = { r: 9, mo: "menor" };
  let ms = -1e9;
  for (const { k, s } of puntajes(C))
    if (s > ms) {
      ms = s;
      mejor = k;
    }
  if (dom >= C.length * 0.6 && C.length > 2) {
    const n: Record<number, number> = {};
    C.forEach((c) => (n[c.r] = (n[c.r] || 0) + 1));
    const r = C[0].r;
    if (n[r] >= C.length / 4) mejor = { r, mo: "blues" };
  }
  return mejor;
}

export const mismoTono = (a: Tono, b: Tono) => a.r == b.r && a.mo == b.mo;

/**
 * Qué parte de las notas de los acordes queda fuera de la escala (0 a 1). En
 * blues los acordes van con la tercera mayor contra la escala menor: ese
 * roce es el estilo, no cuenta.
 */
export function choque(ids: readonly AcordeId[], k: Tono): number {
  const f = k.mo == "blues" ? [0, 2, 3, 4, 5, 6, 7, 9, 10] : MODOS[k.mo].f;
  const notas = ids.flatMap((id) => {
    const c = acorde(id);
    return c.t.map((x) => md(c.r + x - k.r));
  });
  return notas.filter((x) => !f.includes(x)).length / (notas.length || 1);
}

/**
 * Si la guitarra y los acordes suenan en tonos distintos: muchas notas de los
 * acordes quedan afuera de la escala, y hay otro tono donde entran bastante
 * mejor. El que se detecta de los acordes nunca se discute.
 */
export function desencontrados(ids: readonly AcordeId[], k: Tono): boolean {
  const x = choque(ids, k);
  if (x <= 0.2 || mismoTono(k, tonoDe(ids))) return false;
  const otros = puntajes(ids.map(acorde)).map((o) => choque(ids, o.k));
  return x > Math.min(...otros) + 0.1;
}

/**
 * Los otros tonos en que pueden estar los mismos acordes (La menor y Do
 * mayor usan las mismas notas): los mayores y menores, y los demás modos si
 * su acorde está en la canción, que chocan tan poco como k. De más a menos probable.
 */
export function otrosTonos(
  ids: readonly AcordeId[],
  k: Tono,
  cuantos = 3,
): Tono[] {
  const C = ids.map(acorde);
  const tope = Math.min(choque(ids, k), choque(ids, tonoDe(ids))) + 0.001;
  return puntajes(C)
    .filter(
      (x) =>
        !mismoTono(x.k, k) &&
        (x.k.mo == "mayor" ||
          x.k.mo == "menor" ||
          C.some((c) => c.r == x.k.r)) &&
        choque(ids, x.k) <= tope,
    )
    .sort((a, b) => b.s - a.s)
    .slice(0, cuantos)
    .map((x) => x.k);
}

/** Acordes propios del tono, uno por grado de la escala. */
export function propios(k: Tono): AcordeId[] {
  const f = MODOS[k.mo].f;
  if (k.mo == "blues")
    return (
      [
        [0, "7"],
        [5, "7"],
        [7, "7"],
        [0, "m7"],
        [3, "M"],
        [10, "M"],
        [8, "7"],
      ] as const
    ).map(([x, q]) => md(k.r + x) + ":" + q);
  return f.map((x, i) => {
    const t = md(f[(i + 2) % 7] - x);
    const q = md(f[(i + 4) % 7] - x);
    return (
      md(k.r + x) + ":" + (q == 6 ? "d" : q == 8 ? "au" : t == 3 ? "m" : "M")
    );
  });
}

/** Qué hace sentir un acorde dentro del tono, en palabras. */
export function siente(id: AcordeId, k: Tono): string {
  const c = acorde(id);
  const d = md(c.r - k.r);
  const M = c.t.includes(4);
  const mn = MODOS[k.mo].m;
  if (d == 0) return "Descansa. Es la casa.";
  if (d == 1 && M) return "Oscuro y amenazante, muy de metal.";
  if (mn && d == 5 && M)
    return k.mo == "blues"
      ? "Cambia de aire y vuelve."
      : "Sorprende: es el brillo dórico.";
  if (d == 7 && M) return "Tensa y pide volver a la casa.";
  if (!mn && d == 10) return "Rockero, afloja la tensión.";
  if (c.t.includes(6)) return "Inquieta, pide moverse.";
  const f = MODOS[mn ? "menor" : "mayor"].f.indexOf(d);
  return f < 0
    ? "No es del tono: da color y sorpresa."
    : (mn ? SENTIR_MENOR : SENTIR_MAYOR)[f];
}

/** Cuánto "pega" ir del acorde a al b (más alto, más natural). */
export function pega(a: AcordeId, b: AcordeId, k: Tono): number {
  const A = acorde(a);
  const B = acorde(b);
  const d = md(B.r - A.r);
  if (a == b || B.t.includes(6)) return 0;
  const salto: Record<number, number> = {
    5: 3,
    2: 2,
    10: 2,
    8: 2,
    9: 2,
    7: 1.5,
  };
  return (salto[d] || 0) + (B.r == k.r ? 1 : 0);
}
