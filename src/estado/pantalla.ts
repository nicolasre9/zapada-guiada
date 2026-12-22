/*
 * Lo que muestran la cabecera, el aviso y la barra de abajo: el acorde que
 * suena, los compases, lo que dice la página y los botones de la banda. Lo
 * publica la sesión (src/motor/sesion, que lleva el reloj y la banda) y lo dibuja React.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import type { Filtro } from "./creaciones";

/** Afinador, Ayuda, Ajustes, el selector de canciones y Mis creaciones. */
export type PanelId = "pt1" | "ph1" | "ps1" | "pc1" | "pm1";

export interface Boton {
  visible: boolean;
  texto: string;
  /** Para los que se prenden y apagan (aria-pressed). */
  activo?: boolean;
}

export interface Pantalla {
  /** Canción y tono, arriba a la izquierda. */
  cancion: string;
  /** El acorde que suena y el que sigue. */
  acorde: string;
  despues: string;
  /** Los cuatro compases a la vista y cuál suena. */
  compases: string[];
  /** Qué número de compás de la canción es cada uno, y cuántos tiene. */
  numeros: number[];
  total: number;
  actual: number;
  /** Botón para ver los compases que siguen (su descripción), o null. */
  siguientes: string | null;
  /** Por dónde va la vuelta, en semicorcheas (0 a 64), o -1 parado. */
  progreso: number;
  /** Lo que dice la página: un título y un texto. */
  titulo: string;
  texto: string;
  /** Si hay cambios de la canción para deshacer. */
  hayCambios: boolean;
  /** Un rato después de perder algo, el botón Deshacer al lado del texto. */
  deshacer: "cancion" | "riff" | null;
  /** Un rato después de guardar una toma: su id, para encontrarla en la lista. */
  recien: string | null;
  /** Dónde se tocó la última nota. */
  posicion: string;
  /** Empezar o Parar. */
  tocar: string;
  /** Al empezar: el sonido todavía no arrancó. */
  preparando: boolean;
  /** El navegador no deja arrancar el sonido (se ofrece reintentar). */
  trabado: boolean;
  /** La cuenta de entrada: 1 a 4, o null. */
  cuenta: number | null;
  /**
   * La consigna mientras suena la banda, arriba del mástil. Los comentarios
   * de cada nota van aparte, en el renglón de abajo (titulo y texto).
   */
  consigna: {
    titulo: string;
    texto: string;
    /** Si hay turnos: si te toca a vos. */
    tuya?: boolean;
  } | null;
  /** En Libre: en cuántas vueltas, contando la que suena, cambia la consigna. */
  vueltasConsigna: number;
  demo: Boton;
  otra: Boton;
  repetir: Boton;
  /** Qué panel está abierto. */
  panel: PanelId | null;
  /** El botón que abrió el panel, si no es el suyo: ahí vuelve el foco. */
  vuelve: string | null;
  /** Qué se ve en Mis creaciones. */
  creaciones: Filtro;
  /** Hasta dónde tapa la cabecera desde arriba de la escena, en px. */
  cabecera: number;
  /**
   * Modo concentración: solo el mástil, los acordes, la consigna, la
   * tablatura y Empezar. No se guarda: cada visita empieza con todo.
   */
  foco: boolean;
}

export const tiendaPantalla = createStore<Pantalla>()(() => ({
  cancion: "",
  acorde: "",
  despues: "",
  compases: [],
  numeros: [],
  total: 0,
  actual: 0,
  siguientes: null,
  progreso: -1,
  titulo: "",
  texto: "",
  hayCambios: false,
  deshacer: null,
  recien: null,
  posicion: "",
  tocar: "Empezar",
  preparando: false,
  trabado: false,
  cuenta: null,
  consigna: null,
  vueltasConsigna: 2,
  demo: { visible: false, texto: "" },
  otra: { visible: true, texto: "Otra consigna" },
  repetir: { visible: false, texto: "Repetir esta frase", activo: false },
  panel: null,
  vuelve: null,
  creaciones: "todo",
  cabecera: 0,
  foco: false,
}));

export const usePantalla = <T>(elegir: (s: Pantalla) => T) =>
  useStore(tiendaPantalla, elegir);

/**
 * Un texto de la pantalla con la forma de un elemento (`textContent`), para
 * que la sesión lo escriba como lo escribía la app original.
 */
export const textoDe = (
  k:
    | "cancion"
    | "acorde"
    | "despues"
    | "titulo"
    | "texto"
    | "posicion"
    | "tocar",
) => ({
  get textContent() {
    return tiendaPantalla.getState()[k];
  },
  set textContent(v: string | number) {
    tiendaPantalla.setState({ [k]: String(v) });
  },
});

/** Abre un panel, o lo cierra si ya estaba abierto. */
export const alternarPanel = (p: PanelId) =>
  tiendaPantalla.setState((s) => ({
    panel: s.panel == p ? null : p,
    vuelve: null,
  }));

/** Abre un panel (si ya estaba abierto, lo deja). */
export const abrirPanel = (p: PanelId) =>
  tiendaPantalla.setState({ panel: p, vuelve: null });

/** Abre Mis creaciones en las tomas; al cerrar, el foco vuelve al botón `desde`. */
export const verTomas = (desde: string) =>
  tiendaPantalla.setState({ panel: "pm1", creaciones: "toma", vuelve: desde });

export const cerrarPanel = () => tiendaPantalla.setState({ panel: null });
