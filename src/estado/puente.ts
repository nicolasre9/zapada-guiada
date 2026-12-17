/*
 * Acciones que React le pide a la app original y que todavía viven ahí
 * (la banda, cambiar de canción, el micrófono...). La app las registra al
 * iniciar con `registrarAcciones`; hasta entonces no hacen nada.
 */
import type { PanelId } from "./pantalla";

export interface Acciones {
  /** Elegir una canción de la lista: "t3" (incluida) o "m0" (propia). */
  elegirTema(valor: string): void;
  /** Que la banda deje de tocar el riff de la fábrica. */
  sacarRiff(): void;
  /** Empezar o dejar de escuchar la guitarra. */
  alternarMicrofono(): void;
  /** Empezar o parar la banda. */
  tocar(): void;
  /** El segundo botón: que improvise la página, ver una respuesta, etc. */
  demo(): void;
  /** Otra frase, otro solo, otro riff, otra consigna o sorprendeme. */
  otra(): void;
  /** Repetir la misma frase. */
  repetir(): void;
  /** Zapar encima de la canción o del riff. */
  zapar(): void;
  /** Tocar el acorde de uno de los cuatro compases a la vista. */
  tocarCompas(b: number): void;
  /** Ver los cuatro compases que siguen. */
  verSiguientes(): void;
  /** Abrir o cerrar un panel (vuelve el foco a su botón al cerrar). */
  panel(p: PanelId): void;
  /** Abrir Ajustes en la canción. */
  cambiarCancion(): void;
  /** Escuchar una nota de reposo, color o tensión sobre el acorde. */
  oirTipo(k: "r" | "c" | "t"): void;
  /** Escuchar una técnica: primero sin ella y después con ella. */
  oirTecnica(k: "h" | "p" | "s" | "b" | "v"): void;
}

const nada = () => {};

export const acciones: Acciones = {
  elegirTema: nada,
  sacarRiff: nada,
  alternarMicrofono: nada,
  tocar: nada,
  demo: nada,
  otra: nada,
  repetir: nada,
  zapar: nada,
  tocarCompas: nada,
  verSiguientes: nada,
  panel: nada,
  cambiarCancion: nada,
  oirTipo: nada,
  oirTecnica: nada,
};

export function registrarAcciones(a: Partial<Acciones>) {
  Object.assign(acciones, a);
}
