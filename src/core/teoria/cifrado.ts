import { LETRAS, SOLFEO, SUFIJOS } from "./datos";
import { md } from "./notas";
import type { AcordeId, CalidadId, Lectura } from "./tipos";

/** Calidad que corresponde a un sufijo de cifrado ("maj7" → "j"), o undefined. */
export const sufijo = (s: string): CalidadId | undefined =>
  SUFIJOS.find(([x]) => x.test(s))?.[1];

const alteracion = (x: string) => (x == "#" ? 1 : x == "b" ? -1 : 0);

/**
 * Lee un acorde suelto, en cifrado americano ("F#m7") o en español ("Sol7").
 * Ignora el bajo de los acordes con barra ("C/E"). Devuelve null si no lo entiende.
 */
export function leeUno(w: string): AcordeId | null {
  w = w
    .replace("♯", "#")
    .replace("♭", "b")
    .replace(/\/(?!9)[A-G][#b]?$|\/(do|re|mi|fa|sol|la|si)[#b]?$/i, "");
  let m = w.match(/^([A-G])([#b]?)(.*)$/);
  if (m && !/^Do/.test(w)) {
    const q = sufijo(m[3]);
    if (q) return md(LETRAS[m[1]] + alteracion(m[2])) + ":" + q;
  }
  m = w.match(/^(do|re|mi|fa|sol|la|si)([#b]?)(.*)$/i);
  if (m) {
    const q = sufijo(m[3]);
    if (q) return md(SOLFEO[m[1].toLowerCase()] + alteracion(m[2])) + ":" + q;
  }
  return null;
}

/**
 * Lee una progresión escrita a mano, un acorde por compás.
 * Acepta separadores (| , ; -), repeticiones ("x2") y "%" (repetir el anterior).
 * Ejemplo: "Am | F  C x2 | %".
 */
export function lee(t: string): Lectura {
  const c: AcordeId[] = [];
  const mal: string[] = [];
  const palabras = t
    .replace(/[()\[\]](?=x\d|$|\s)/g, " ")
    .split(/[\s|,;]+|\s[-–—>]+\s/)
    .filter((x) => x && !/^[-–—>:]+$/.test(x));
  for (const w of palabras) {
    const x = w.match(/^x(\d+)$/i);
    if (x && c.length) {
      for (let i = 1; i < Math.min(16, +x[1]); i++) c.push(c[c.length - 1]);
      continue;
    }
    if (w == "%" && c.length) {
      c.push(c[c.length - 1]);
      continue;
    }
    const q = leeUno(w);
    if (q) c.push(q);
    else mal.push(w);
  }
  return { c: c.slice(0, 32), mal, mas: c.length > 32 };
}
