/*
 * Acciones que React le pide a la app original y que todavía viven ahí
 * (cambiar de canción, sacar el riff, abrir el micrófono...). La app las
 * registra al iniciar con `registrarAcciones`; hasta entonces no hacen nada.
 */
export interface Acciones {
  /** Elegir una canción de la lista: "t3" (incluida) o "m0" (propia). */
  elegirTema(valor: string): void;
  /** Que la banda deje de tocar el riff de la fábrica. */
  sacarRiff(): void;
  /** Empezar o dejar de escuchar la guitarra. */
  alternarMicrofono(): void;
}

const nada = () => {};

export const acciones: Acciones = {
  elegirTema: nada,
  sacarRiff: nada,
  alternarMicrofono: nada,
};

export function registrarAcciones(a: Partial<Acciones>) {
  Object.assign(acciones, a);
}
