"use client";

import { createPortal } from "react-dom";

import { PanelAyuda } from "@/components/ayuda/PanelAyuda";

import { useLugar } from "./lugar";

/*
 * El contenido de la Ayuda, de React, dentro del panel de la app original
 * (#ph1). Abrir y cerrar el panel sigue a cargo de la app original.
 */
export function AyudaEnLaApp() {
  const lugar = useLugar("ph1");
  return lugar && createPortal(<PanelAyuda />, lugar);
}
