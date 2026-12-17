"use client";

/*
 * Los paneles laterales (Afinador, Ayuda y Ajustes): se abre uno a la vez
 * desde la barra. Al abrirse toman el foco; Escape o la cruz los cierran y
 * el foco vuelve a su botón. Usan las clases de la app original (.pn).
 */
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

import { PanelAfinador } from "@/components/afinador/PanelAfinador";
import { PanelAjustes } from "@/components/ajustes/PanelAjustes";
import { PanelAyuda } from "@/components/ayuda/PanelAyuda";
import {
  cerrarPanel,
  tiendaPantalla,
  usePantalla,
  type PanelId,
} from "@/estado/pantalla";

/** El botón de la barra que abre cada panel. */
export const BOTON: Record<PanelId, string> = {
  pt1: "bt",
  ph1: "bh",
  ps1: "bs",
};

const sinCambios = () => () => {};

export function Paneles() {
  // Solo en el cliente: los paneles leen el estado guardado en el navegador.
  const cliente = useSyncExternalStore(
    sinCambios,
    () => true,
    () => false,
  );
  const abierto = usePantalla((s) => s.panel);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const p = tiendaPantalla.getState().panel;
      if (e.key == "Escape" && p) cerrar(p);
    };
    addEventListener("keydown", alTeclear);
    return () => removeEventListener("keydown", alTeclear);
  }, []);

  if (!cliente) return null;
  return (
    <>
      <Panel id="pt1" titulo="Afinador" abierto={abierto == "pt1"}>
        <PanelAfinador />
      </Panel>
      <Panel id="ph1" titulo="Ayuda" abierto={abierto == "ph1"}>
        <PanelAyuda />
      </Panel>
      <Panel id="ps1" titulo="Ajustes" abierto={abierto == "ps1"}>
        <PanelAjustes />
      </Panel>
    </>
  );
}

/** Cierra el panel y devuelve el foco a su botón de la barra. */
function cerrar(p: PanelId) {
  cerrarPanel();
  document.getElementById(BOTON[p])?.focus({ preventScroll: true });
}

function Panel(p: {
  id: PanelId;
  titulo: string;
  abierto: boolean;
  children: ReactNode;
}) {
  const caja = useRef<HTMLElement>(null);
  useEffect(() => {
    if (p.abierto) caja.current?.focus({ preventScroll: true });
  }, [p.abierto]);
  return (
    <aside
      ref={caja}
      className="pn"
      id={p.id}
      role="dialog"
      aria-label={p.titulo}
      tabIndex={-1}
      hidden={!p.abierto}
    >
      <header>
        <h2>{p.titulo}</h2>
        <button
          type="button"
          aria-label={`Cerrar ${p.titulo.toLowerCase()}`}
          onClick={() => cerrar(p.id)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </header>
      {p.children}
    </aside>
  );
}
