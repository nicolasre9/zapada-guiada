/*
 * Abrir la Ayuda: desde la barra siempre en "Este modo"; desde la tablatura,
 * en Técnicas y sobre la que está sonando.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import { abrirPanel, alternarPanel, tiendaPantalla } from "@/estado/pantalla";
import { cambiar } from "@/estado/zapada";

import type { Tecnica } from "./textos";

/** La técnica a la que hay que llevar la vista al abrir Técnicas. */
const tiendaFoco = createStore<{ tecnica: Tecnica | null }>()(() => ({
  tecnica: null,
}));

export const useTecnicaEnFoco = () => useStore(tiendaFoco, (s) => s.tecnica);
export const soltarFoco = () => tiendaFoco.setState({ tecnica: null });

/** El botón Ayuda de la barra: abre en "Este modo", o cierra. */
export function alternarAyuda() {
  if (tiendaPantalla.getState().panel != "ph1") cambiar({ ay: "modo" });
  alternarPanel("ph1");
}

/** Abre la Ayuda en Técnicas, sobre `k`. */
export function verTecnica(k: Tecnica) {
  tiendaFoco.setState({ tecnica: k });
  cambiar({ ay: "tec" });
  abrirPanel("ph1");
}

export const esTecnica = (k: string): k is Tecnica =>
  ["h", "p", "s", "b", "v"].includes(k);
