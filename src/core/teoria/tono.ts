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
      if (s > ms) {
        ms = s;
        mejor = { r, mo };
      }
    }
  }
  if (dom >= C.length * 0.6 && C.length > 2) {
    const n: Record<number, number> = {};
    C.forEach((c) => (n[c.r] = (n[c.r] || 0) + 1));
    const r = C[0].r;
    if (n[r] >= C.length / 4) mejor = { r, mo: "blues" };
  }
  return mejor;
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
