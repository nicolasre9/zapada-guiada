import {
  CIFRADO_BEMOLES,
  CIFRADO_SOSTENIDOS,
  MODOS,
  NOTAS_BEMOLES,
  NOTAS_SOSTENIDOS,
} from "./datos";
import type { Notacion, Sistema, Tono } from "./tipos";

/** Módulo positivo: md(-1) = 11. */
export const md = (a: number, n = 12): number => ((a % n) + n) % n;

/** Tonos cuya mayor relativa se escribe con bemoles (Fa, Sib, Mib, Lab, Reb). */
const CON_BEMOLES = [5, 10, 3, 8, 1];

/**
 * Nombres de notas para un tono, con bemoles o con sostenidos según su
 * armadura, en el sistema elegido: Do Re Mi o C D E. Las notas y los acordes
 * van en el mismo sistema ("La" y "Lam", o "A" y "Am"), nunca mezclados.
 */
export function notacionDe(k: Tono, sistema: Sistema): Notacion {
  const bemoles = CON_BEMOLES.includes(md(k.r + MODOS[k.mo].j));
  const n =
    sistema == "c"
      ? bemoles
        ? CIFRADO_BEMOLES
        : CIFRADO_SOSTENIDOS
      : bemoles
        ? NOTAS_BEMOLES
        : NOTAS_SOSTENIDOS;
  return { notas: n, cifrado: n };
}

/** Nombres sin tono (las cuerdas al aire, el afinador): con sostenidos. */
export const nombresSueltos = (sistema: Sistema): readonly string[] =>
  sistema == "c" ? CIFRADO_SOSTENIDOS : NOTAS_SOSTENIDOS;

/**
 * Una tónica para elegir, sin tono todavía: las teclas negras, con sus dos
 * nombres ("Re# / Mib").
 */
export function nombreDeTonica(r: number, sistema: Sistema): string {
  const s = nombresSueltos(sistema)[r];
  const b = (sistema == "c" ? CIFRADO_BEMOLES : NOTAS_BEMOLES)[r];
  return s == b ? s : `${s} / ${b}`;
}

/**
 * Un texto con notas o acordes marcados entre llaves, escritos en Do Re Mi
 * ("resolvé en {Mi}", "{Lam} {Fa} {Do}"), en el sistema elegido: "resolvé en
 * Mi" o "resolvé en E", "Lam Fa Do" o "Am F C".
 */
export function conNotas(texto: string, sistema: Sistema) {
  return texto.replace(
    /\{(Do|Re|Mi|Fa|Sol|La|Si)([#b]?)([^}]*)\}/g,
    (_, raiz: string, alt: string, resto: string) => {
      if (sistema == "do") return raiz + alt + resto;
      const l = CIFRADO_SOSTENIDOS[NOTAS_SOSTENIDOS.indexOf(raiz as never)];
      return l + alt + resto;
    },
  );
}
