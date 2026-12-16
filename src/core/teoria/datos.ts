// Datos portados tal cual del index.html original (commit 3097054).
// Verificados contra src/core/__fixtures__/original.json.

import type { Calidad, CalidadId, Modo, ModoId } from "./tipos";

/** Nombres de notas en solfeo, con sostenidos y con bemoles. */
export const NOTAS_SOSTENIDOS = [
  "Do",
  "Do#",
  "Re",
  "Re#",
  "Mi",
  "Fa",
  "Fa#",
  "Sol",
  "Sol#",
  "La",
  "La#",
  "Si",
] as const;
export const NOTAS_BEMOLES = [
  "Do",
  "Reb",
  "Re",
  "Mib",
  "Mi",
  "Fa",
  "Solb",
  "Sol",
  "Lab",
  "La",
  "Sib",
  "Si",
] as const;
/** Nombres de notas en cifrado americano, con sostenidos y con bemoles. */
export const CIFRADO_SOSTENIDOS = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;
export const CIFRADO_BEMOLES = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

/**
 * Modos y escalas, en semitonos desde la tónica.
 * f escala completa, p pentatónica, t tres notas, m 1 si es menor,
 * j distancia a su mayor relativa (decide si se nombra con bemoles).
 */
export const MODOS: Record<ModoId, Modo> = {
  menor: {
    n: "menor",
    f: [0, 2, 3, 5, 7, 8, 10],
    p: [0, 3, 5, 7, 10],
    t: [0, 3, 5],
    m: 1,
    j: 3,
  },
  mayor: {
    n: "mayor",
    f: [0, 2, 4, 5, 7, 9, 11],
    p: [0, 2, 4, 7, 9],
    t: [0, 2, 4],
    m: 0,
    j: 0,
  },
  dorico: {
    n: "dórico",
    f: [0, 2, 3, 5, 7, 9, 10],
    p: [0, 3, 5, 7, 10],
    t: [0, 3, 5],
    m: 1,
    j: 10,
  },
  mixo: {
    n: "mixolidio",
    f: [0, 2, 4, 5, 7, 9, 10],
    p: [0, 2, 4, 7, 9],
    t: [0, 2, 4],
    m: 0,
    j: 5,
  },
  frigio: {
    n: "frigio",
    f: [0, 1, 3, 5, 7, 8, 10],
    p: [0, 3, 5, 7, 10],
    t: [0, 3, 5],
    m: 1,
    j: 8,
  },
  armonica: {
    n: "menor armónica",
    f: [0, 2, 3, 5, 7, 8, 11],
    p: [0, 3, 5, 7, 8],
    t: [0, 3, 5],
    m: 1,
    j: 3,
  },
  blues: {
    n: "blues",
    f: [0, 3, 5, 6, 7, 10],
    p: [0, 3, 5, 7, 10],
    t: [0, 3, 5],
    m: 1,
    j: 3,
  },
};

/**
 * Calidades de acorde. s sufijo, t notas de reposo (tríada), e agregados.
 * Los ids (M, m, 7, m7, j, ...) se guardan en localStorage: no cambiarlos.
 */
export const CALIDADES: Record<CalidadId, Calidad> = {
  "5": { s: "5", t: [0, 7], e: [] },
  "6": { s: "6", t: [0, 4, 7], e: [9] },
  "7": { s: "7", t: [0, 4, 7], e: [10] },
  "9": { s: "9", t: [0, 4, 7], e: [10, 2] },
  M: { s: "", t: [0, 4, 7], e: [] },
  m: { s: "m", t: [0, 3, 7], e: [] },
  m7: { s: "m7", t: [0, 3, 7], e: [10] },
  j: { s: "maj7", t: [0, 4, 7], e: [11] },
  s2: { s: "sus2", t: [0, 2, 7], e: [] },
  s4: { s: "sus4", t: [0, 5, 7], e: [] },
  a9: { s: "add9", t: [0, 4, 7], e: [2] },
  ma9: { s: "madd9", t: [0, 3, 7], e: [2] },
  m9: { s: "m9", t: [0, 3, 7], e: [10, 2] },
  j9: { s: "maj9", t: [0, 4, 7], e: [11, 2] },
  jl: { s: "maj7#11", t: [0, 4, 7], e: [11, 6] },
  m6: { s: "m6", t: [0, 3, 7], e: [9] },
  d: { s: "dim", t: [0, 3, 6], e: [] },
  h: { s: "m7b5", t: [0, 3, 6], e: [10] },
  au: { s: "aug", t: [0, 4, 8], e: [] },
};

/** Sufijos de cifrado aceptados por el parser y la calidad a la que corresponden. */
export const SUFIJOS: ReadonlyArray<readonly [RegExp, CalidadId]> = [
  [/^(maj7#11|maj7\(#11\)|lyd)$/i, "jl"],
  [/^(M7|maj7|Maj7|MAJ7|ma7|△7?|Δ7?|7M|maj)$/, "j"],
  [/^(M9|maj9|Maj9)$/, "j9"],
  [/^(m|min|mi|-)$/, "m"],
  [/^(m7b5|m7\(b5\)|ø7?|min7b5|-7b5)$/i, "h"],
  [/^(m7|min7|mi7|-7)$/, "m7"],
  [/^(m9|min9|m11|min11|m7\(9\)|m7\/9)$/, "m9"],
  [/^(m6|min6)$/, "m6"],
  [/^(madd9|m\(add9\)|madd2|m2)$/i, "ma9"],
  [/^(add9|\(add9\)|add2|2)$/i, "a9"],
  [/^$|^M$/, "M"],
  [/^(7|7b9|7#9|7#5|7b5|dom7)$/, "7"],
  [/^(9|13|11|7\(9\)|7\/9)$/, "9"],
  [/^sus2$/i, "s2"],
  [/^(sus4?|7sus4?|9sus4?)$/i, "s4"],
  [/^5$/, "5"],
  [/^(dim7?|°7?|o7?|º7?)$/i, "d"],
  [/^(6|6\/9|69)$/, "6"],
  [/^(aug|\+|#5|\+5)$/i, "au"],
];

export const LETRAS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
export const SOLFEO: Record<string, number> = {
  do: 0,
  re: 2,
  mi: 4,
  fa: 5,
  sol: 7,
  la: 9,
  si: 11,
};

/** Qué hace sentir cada grado de la escala, en menor y en mayor. */
export const SENTIR_MENOR = [
  "Descansa. Es la casa.",
  "Inquieta, pide moverse.",
  "Aclara, entra luz.",
  "Se pone íntimo y triste.",
  "Oscurece y tira hacia la casa.",
  "Abre el paisaje, nostálgico.",
  "Empuja hacia adelante.",
] as const;
export const SENTIR_MAYOR = [
  "Descansa. Es la casa.",
  "Suave, prepara el movimiento.",
  "Melancólico, de paso.",
  "Abre y levanta.",
  "Empuja fuerte hacia la casa.",
  "Se pone triste sin irse lejos.",
  "Inquieta, pide moverse.",
] as const;
