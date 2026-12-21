/*
 * Los atajos de teclado, para practicar con la guitarra en las manos: una
 * letra por acción, sin modificadores. No actúan al escribir en un campo,
 * con un panel abierto ni dentro del editor de tomas, que tiene los suyos
 * (src/components/toma/teclado.ts). La barra espaciadora, Empezar y Parar,
 * la maneja la sesión (src/motor/sesion.ts).
 */

export type Atajo =
  | "otra"
  | "ejemplo"
  | "repetir"
  | "lento"
  | "rapido"
  | "metronomo"
  | "guardar"
  | "tablatura"
  | "concentracion"
  | "ayuda"
  | "salir";

const TECLAS: Partial<Record<string, Atajo>> = {
  n: "otra",
  e: "ejemplo",
  r: "repetir",
  "-": "lento",
  "+": "rapido",
  "=": "rapido",
  m: "metronomo",
  g: "guardar",
  t: "tablatura",
  c: "concentracion",
  "?": "ayuda",
  Escape: "salir",
};

export interface TeclaPulsada {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

/** El atajo de una tecla, o null (con Ctrl, Alt o Cmd, ninguno). */
export function atajoDe(e: TeclaPulsada): Atajo | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null;
  const key = e.key.length == 1 ? e.key.toLowerCase() : e.key;
  return TECLAS[key] ?? null;
}

/** Donde las teclas son para escribir o tienen otro uso: sin atajos. */
export const SIN_ATAJOS =
  "input,textarea,select,[contenteditable]:not([contenteditable=false]),[data-sin-atajos],[data-sin-atajos] *";
