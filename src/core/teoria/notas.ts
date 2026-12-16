import {
  CIFRADO_BEMOLES,
  CIFRADO_SOSTENIDOS,
  MODOS,
  NOTAS_BEMOLES,
  NOTAS_SOSTENIDOS,
} from "./datos";
import type { Notacion, Tono } from "./tipos";

/** Módulo positivo: md(-1) = 11. */
export const md = (a: number, n = 12): number => ((a % n) + n) % n;

/** Tonos cuya mayor relativa se escribe con bemoles (Fa, Sib, Mib, Lab, Reb). */
const CON_BEMOLES = [5, 10, 3, 8, 1];

/** Nombres de notas para un tono: con bemoles o con sostenidos según su armadura. */
export function notacionDe(k: Tono): Notacion {
  const bemoles = CON_BEMOLES.includes(md(k.r + MODOS[k.mo].j));
  return bemoles
    ? { notas: NOTAS_BEMOLES, cifrado: CIFRADO_BEMOLES }
    : { notas: NOTAS_SOSTENIDOS, cifrado: CIFRADO_SOSTENIDOS };
}
