import type { AcordeId, GeneroId, ModoId, Tono } from "@/core";

import type { AjusteRiff } from "./riff";

/*
 * Acciones que React le pide a la sesión (src/motor/sesion): la banda,
 * cambiar de canción, el micrófono... La sesión las registra al iniciar con
 * `registrarAcciones`; hasta entonces no hacen nada.
 */
export interface Acciones {
  /** Elegir una canción de la lista: "t3" (incluida) o "m0" (propia). */
  elegirTema(valor: string): void;
  /** Escuchar los primeros acordes de una canción de la lista, sin elegirla. */
  escucharTema(valor: string): void;
  /** Abrir una canción nueva, sin guardar, para escribirle los acordes. */
  nuevaCancion(): void;
  /** Que la banda deje de tocar el riff de la fábrica. */
  sacarRiff(): void;
  /** Empezar o dejar de escuchar la guitarra. */
  alternarMicrofono(): void;
  /** Empezar o parar la banda. */
  tocar(): void;
  /**
   * En Libre: guardar como toma lo que se viene tocando (o, con su id, uno de
   * los registros que quedaron sin guardar).
   */
  guardarRegistro(id?: string): void;
  /** Olvidar un registro sin guardar. */
  descartarRegistro(id: string): void;
  /** Escuchar una toma, guardada o no (su id), a tempo o lenta. */
  escucharToma(id: string, lenta: boolean): void;
  /** Dejar de escuchar la toma. */
  pararToma(): void;
  /** El segundo botón: que improvise la página, ver una respuesta, etc. */
  demo(): void;
  /** Otra frase, otro solo, otro riff, otra consigna u otros acordes. */
  otra(): void;
  /** Repetir la misma frase. */
  repetir(): void;
  /** Zapar encima de la canción o del riff. */
  zapar(): void;
  /** Tocar el acorde de uno de los cuatro compases a la vista. */
  tocarCompas(b: number): void;
  /** Si el sonido no arrancó al empezar: volver a intentarlo. */
  reintentarAudio(): void;
  /** Ver los cuatro compases que siguen. */
  verSiguientes(): void;
  /** Abrir el selector de canciones. */
  cambiarCancion(): void;
  /** Escuchar una nota de reposo, color o tensión sobre el acorde. */
  oirTipo(k: "r" | "c" | "t"): void;
  /** La misión de la primera visita: una frase de tres notas que cierra en reposo. */
  oirMision(): void;
  /** Escuchar una técnica: primero sin ella y después con ella. */
  oirTecnica(k: "h" | "p" | "s" | "b" | "v"): void;
  /** Que suene una cuerda al aire (altura MIDI), de referencia. */
  oirCuerda(m: number): void;
  /** Si el afinador está escuchando el micrófono. */
  afinadorOyendo(): boolean;
  /** Escuchar la frase de la tablatura sola, a tempo o lenta. */
  escucharFrase(lenta: boolean): void;
  /** Elegir (o soltar) una nota del riff para editarla. */
  elegirNotaRiff(id: number): void;
  /** Elegir una parte del solo (para verla o practicarla). */
  elegirSeccion(i: number): void;
  /** Practicar solo la parte elegida, o volver al solo entero. */
  practicarSeccion(): void;
  /** Cambiar un ajuste del riff (cantidad, dibujo, remate, toque, si sigue los acordes). */
  cambiarRiff(k: AjusteRiff, v: string | number): void;
  /** Otro ritmo u otro dibujo, con los mismos ajustes. */
  otroRitmo(): void;
  otroDibujo(): void;
  /** Volver al riff anterior. */
  volverRiff(): void;
  /** Mover la nota elegida un escalón (+1 más aguda, -1 más grave). */
  moverNotaRiff(paso: 1 | -1): void;
  /** Cambiar la nota elegida por la que se tocó en el mástil. */
  reemplazarNotaRiff(): void;
  /** Silenciar la nota elegida, o que vuelva a sonar. */
  silenciarNotaRiff(): void;
  /** Guardar el riff en este navegador, con ese nombre (vacío: "Riff n"). */
  guardarRiff(nombre?: string): void;
  /** En Frases: guardar la frase que se ve como favorita. */
  guardarFrase(): void;
  /** Abrir una frase favorita en Frases (con su canción, si era otra). */
  abrirFrase(id: string): void;
  /** Cargar un riff guardado. */
  elegirRiffGuardado(i: number): void;
  /** Borrar el guardado igual al riff que suena. */
  borrarRiffGuardado(): void;
  /** Devolver a la lista el riff recién borrado. */
  deshacerBorradoDeRiff(): void;
  /** Cambiar los acordes de la canción (ya leídos), un acorde por compás. */
  cambiarAcordes(c: AcordeId[]): void;
  /**
   * Llevar la canción a otro tono (con sus acordes), "a" para detectarlo de
   * los acordes, o un tono completo para decir en cuál están, sin moverlos.
   */
  cambiarTono(v: number | "a" | Tono): void;
  cambiarEscala(mo: ModoId): void;
  cambiarGenero(g: GeneroId): void;
  /** Correr toda la canción d semitonos. */
  transponer(d: number): void;
  /** Guardar la canción en este navegador con ese nombre. */
  guardarCancion(nombre: string): void;
  /** Borrarla de las canciones propias. */
  borrarCancion(): void;
  /** Borrar la canción propia i, abierta o no. Devuelve cómo reponerla. */
  quitarCancion(i: number): () => void;
  /** Cambiarle el nombre a la canción propia i. */
  renombrarCancion(i: number, nombre: string): void;
  /** Volver atrás el último cambio de la canción (también elegir otra, guardar o borrar). */
  deshacerCancion(): void;
  /** Elegir un compás de la canción (suena su acorde). */
  elegirCompas(b: number): void;
  /** Tocar el compás elegido con la forma simple (0) o con más atmósfera (1). */
  elegirVersion(v: number): void;
  /** Cambiar el acorde del compás elegido. */
  cambiarAcordeCompas(id: AcordeId): void;
  /** Repetir el compás elegido justo después, o quitarlo. */
  agregarCompas(): void;
  quitarCompas(): void;
  /** Cambiar el patrón de la mano derecha; si se pintó un casillero, que suene. */
  cambiarPatron(p: string, casillero?: number): void;
}

const nada = () => {};

export const acciones: Acciones = {
  elegirTema: nada,
  escucharTema: nada,
  nuevaCancion: nada,
  sacarRiff: nada,
  alternarMicrofono: nada,
  tocar: nada,
  guardarRegistro: nada,
  descartarRegistro: nada,
  escucharToma: nada,
  pararToma: nada,
  demo: nada,
  otra: nada,
  repetir: nada,
  zapar: nada,
  tocarCompas: nada,
  reintentarAudio: nada,
  verSiguientes: nada,
  cambiarCancion: nada,
  oirTipo: nada,
  oirMision: nada,
  guardarFrase: nada,
  abrirFrase: nada,
  oirTecnica: nada,
  oirCuerda: nada,
  afinadorOyendo: () => false,
  escucharFrase: nada,
  elegirNotaRiff: nada,
  elegirSeccion: nada,
  practicarSeccion: nada,
  cambiarRiff: nada,
  otroRitmo: nada,
  otroDibujo: nada,
  volverRiff: nada,
  moverNotaRiff: nada,
  reemplazarNotaRiff: nada,
  silenciarNotaRiff: nada,
  guardarRiff: nada,
  elegirRiffGuardado: nada,
  borrarRiffGuardado: nada,
  deshacerBorradoDeRiff: nada,
  cambiarAcordes: nada,
  cambiarTono: nada,
  cambiarEscala: nada,
  cambiarGenero: nada,
  transponer: nada,
  guardarCancion: nada,
  borrarCancion: nada,
  quitarCancion: () => nada,
  renombrarCancion: nada,
  deshacerCancion: nada,
  elegirCompas: nada,
  elegirVersion: nada,
  cambiarAcordeCompas: nada,
  agregarCompas: nada,
  quitarCompas: nada,
  cambiarPatron: nada,
};

export function registrarAcciones(a: Partial<Acciones>) {
  Object.assign(acciones, a);
}
