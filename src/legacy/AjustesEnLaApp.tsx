"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { PanelAjustes } from "@/components/ajustes/PanelAjustes";

const sinCambios = () => () => {};

/*
 * El contenido del panel de Ajustes, de React, dentro del panel de la app
 * original (#ps1). Abrirlo y cerrarlo sigue a cargo de la app original, igual
 * que la Ayuda y el Afinador.
 */
export function AjustesEnLaApp() {
  const lugar = useSyncExternalStore(
    sinCambios,
    () => document.getElementById("ps1"),
    () => null,
  );
  return lugar && createPortal(<PanelAjustes />, lugar);
}
