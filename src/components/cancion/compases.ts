/*
 * Lo que muestra "Compás por compás" y "La mano derecha", calculado de la
 * canción: las formas de cada acorde, qué cambia de un compás al siguiente,
 * qué acordes van bien y cómo se pinta el patrón.
 */
import {
  GENEROS,
  GOLPES,
  MODOS,
  PATRONES,
  acorde,
  md,
  nombreAcorde,
  notacionDe,
  type Sistema,
  pega,
  propios,
  siente,
  versiones,
  type AcordeId,
  type CalidadId,
  type Tema,
  type Tono,
  type Version,
} from "@/core";

/** Hasta cuántos compases se puede alargar la canción. */
export const MAX_COMPASES = 32;

/** La escala completa del tono, en clases de altura. */
export const escalaDe = (k: Tono) => MODOS[k.mo].f.map((x) => md(x + k.r));

/** Las formas de tocar el acorde de cada compás (la simple y quizás otra). */
export function formasDe(
  s: Pick<Tema, "c" | "k">,
  sistema: Sistema,
): Version[][] {
  const escala = escalaDe(s.k);
  const cifrado = notacionDe(s.k, sistema).cifrado;
  const m = new Map<AcordeId, Version[]>();
  return s.c.map((id) => {
    if (!m.has(id)) m.set(id, versiones(id, escala, cifrado));
    return m.get(id)!;
  });
}

/** La forma que se toca en un compás, según la versión elegida. */
export const formaDe = (V: Version[], v: number | undefined) =>
  V[Math.min(v || 0, V.length - 1)];

const ORD = ["1ª", "2ª", "3ª", "4ª", "5ª", "6ª"];

/** Qué dedos quedan apoyados al pasar de una forma a la siguiente. */
export function textoDelCambio(o: Version, q: Version) {
  if (o[0] == q[0])
    return `${o[0]} sigue igual en el próximo compás: podés variar el ritmo.`;
  const same = [0, 1, 2, 3, 4, 5]
    .filter((x) => o[1][x] > 0 && o[1][x] == q[1][x] && o[2][x] == q[2][x])
    .reverse()
    .map((x) => `${ORD[5 - x]} cuerda, traste ${o[1][x]}`);
  return same.length
    ? `Al pasar de ${o[0]} a ${q[0]} dejá apoyado: ${same.join("; ")}. El resto se mueve alrededor.`
    : `De ${o[0]} a ${q[0]} se mueven todos los dedos. Llegá primero con el bajo y completá después.`;
}

/**
 * Los acordes para elegir en un compás: los del tono, primero los tres que
 * mejor siguen al anterior ("bien"), y el que ya está si no es del tono.
 * `grupos` los reparte con un título, para que ninguno parezca "malo".
 */
export function elegibles(s: Pick<Tema, "c" | "k">, sel: number) {
  const N = s.c.length;
  const pv = s.c[(sel + N - 1) % N];
  const me = s.c[sel];
  const P = propios(s.k);
  const bien =
    N > 1
      ? [...new Set(P)]
          .filter((x) => x != pv)
          .sort((a, b) => pega(pv, b, s.k) - pega(pv, a, s.k))
          .slice(0, 3)
      : [];
  const otros = [...new Set(P.filter((c) => !bien.includes(c)))];
  const fuera = P.includes(me) ? [] : [me];
  const grupos = [
    { titulo: "Los que mejor siguen al anterior", acordes: bien },
    { titulo: bien.length ? "Otros del tono" : "Los del tono", acordes: otros },
    { titulo: "De afuera del tono", acordes: fuera },
  ].filter((g) => g.acordes.length);
  return { lista: grupos.flatMap((g) => g.acordes), bien, grupos };
}

const yy = (l: string[]) =>
  l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l.at(-1);

/** Qué hace sentir el acorde del compás y qué notas comparte con el anterior. */
export function textoDelAcorde(
  s: Pick<Tema, "c" | "k">,
  sel: number,
  sistema: Sistema,
) {
  const N = s.c.length;
  const me = s.c[sel];
  const pv = s.c[(sel + N - 1) % N];
  const { notas, cifrado } = notacionDe(s.k, sistema);
  const A = acorde(me);
  const B = acorde(pv);
  const com = A.t
    .map((i) => md(i + A.r))
    .filter((x) => B.t.some((i) => md(i + B.r) == x))
    .map((x) => notas[x]);
  return (
    siente(me, s.k) +
    (com.length && me != pv
      ? ` Con ${nombreAcorde(B, cifrado)}, el anterior, comparte ${yy(com)}.`
      : "")
  );
}

/** Los tipos de acorde para "Otro acorde". */
export const TIPOS: [CalidadId, string][] = [
  ["M", "mayor"],
  ["m", "menor"],
  ["7", "7"],
  ["m7", "m7"],
  ["j", "maj7"],
  ["s2", "sus2"],
  ["s4", "sus4"],
  ["a9", "add9"],
  ["ma9", "madd9"],
  ["5", "5 (quinta)"],
  ["9", "9"],
  ["m9", "m9"],
  ["j9", "maj9"],
  ["6", "6"],
  ["m6", "m6"],
  ["d", "dim"],
  ["h", "m7b5"],
  ["au", "aug"],
];

/** El patrón de mano derecha de la canción: el propio o el del género. */
export const patronDe = (s: Pick<Tema, "p" | "g">) =>
  s.p || PATRONES[GENEROS[s.g].p];

const SIGNO: Record<string, string> = {
  X: "x",
  O: "5ª",
  M: "5x",
  Q: "5",
  Z: "6",
  ".": "",
};

/** Cómo se ve un casillero del patrón. */
export function casillero(k: string, i: number) {
  const signo = "RK".includes(k) ? (i % 2 ? "↑" : "↓") : (SIGNO[k] ?? k);
  const cuenta = i % 4 ? (i % 2 ? "" : "y") : String(i / 4 + 1);
  const clase =
    k == "." ? "" : "RKO".includes(k) ? "R" : "XM".includes(k) ? "X" : "N";
  const nombre = k == "." ? "vacío" : (GOLPES.find((g) => g[0] == k)?.[1] ?? k);
  return { signo, cuenta, clase, nombre };
}
