import type { ModoId } from "../teoria/tipos";

export type GeneroId =
  | "balada"
  | "ambiental"
  | "blues"
  | "rock"
  | "metal"
  | "funk"
  | "pop"
  | "reggae"
  | "power"
  | "grunge"
  | "grungeLento"
  | "grungeLimpio";

/** Cómo toca la banda un género. Los patrones tienen una letra por semicorchea. */
export interface Genero {
  n: string;
  bpm: number;
  /** 1 si va con swing. */
  sw?: number;
  /** Patrón de mano derecha por defecto (clave de PATRONES). */
  p: string;
  /** Sonido de guitarra: limpia, crunch o pesada. */
  snd: string;
  /** Volumen del pad. */
  pad: number;
  /** Bombo, y variante para el cuarto compás. */
  k: string;
  k2?: string;
  /** Redoblante. */
  s: string;
  /** Platillo. */
  h: string;
  /** Bajo, y variante para el cuarto compás. */
  b: string;
  b4?: string;
  /** Cuánto suena el viento (pad con ruido). */
  wi: number;
  /** Cuántos golpes fantasma mete el redoblante (0–1; sin dato, ninguno). */
  fa?: number;
}

/** [nombre, género, tónica, modo, acordes, descripción, bpm?] */
export type CancionBase =
  | [string, GeneroId, number, ModoId, string, string]
  | [string, GeneroId, number, ModoId, string, string, number];
