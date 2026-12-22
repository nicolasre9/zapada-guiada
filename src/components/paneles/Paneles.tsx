"use client";

/*
 * Los paneles laterales (Afinador, Ayuda, Ajustes y Canciones): se abre uno
 * a la vez, desde la barra o, el de Canciones, desde el nombre de la canción. Al abrirse toman el foco; Escape o la cruz los cierran y
 * el foco vuelve a su botón. A la derecha en la pantalla grande; en el
 * celular, una hoja que sube desde abajo.
 */
import { X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

import { PanelAfinador } from "@/components/afinador/PanelAfinador";
import { PanelAjustes } from "@/components/ajustes/PanelAjustes";
import { PanelAyuda } from "@/components/ayuda/PanelAyuda";
import { PanelCanciones } from "@/components/canciones/PanelCanciones";
import { AvisoDeBorrado } from "@/components/creaciones/AvisoDeBorrado";
import { PanelCreaciones } from "@/components/creaciones/PanelCreaciones";
import { Button } from "@/components/ui/button";
import {
  cerrarPanel,
  tiendaPantalla,
  usePantalla,
  type PanelId,
} from "@/estado/pantalla";

/** El botón que abre cada panel (el de Canciones, el nombre de arriba). */
export const BOTON: Record<PanelId, string> = {
  pt1: "bt",
  ph1: "bh",
  ps1: "bs",
  pc1: "sn",
  pm1: "bl",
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
      // un menú abierto se cierra primero, sin cerrar el panel
      if (e.key == "Escape" && p && !e.defaultPrevented) cerrar(p);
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
      <Panel id="pc1" titulo="Canciones" abierto={abierto == "pc1"}>
        {/* de nuevo cada vez que se abre: sin la búsqueda de la vez anterior */}
        <PanelCanciones key={abierto == "pc1" ? "abierto" : "cerrado"} />
      </Panel>
      <Panel id="pm1" titulo="Mis creaciones" abierto={abierto == "pm1"}>
        <PanelCreaciones />
      </Panel>
      <AvisoDeBorrado />
    </>
  );
}

/** Cierra el panel y devuelve el foco a su botón de la barra. */
function cerrar(p: PanelId) {
  const { vuelve } = tiendaPantalla.getState();
  cerrarPanel();
  document.getElementById(vuelve ?? BOTON[p])?.focus({ preventScroll: true });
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
      className="fixed inset-y-0 right-0 z-20 flex w-[min(430px,100%)] flex-col bg-deep shadow-[-14px_0_40px_#0009] outline-none max-[620px]:top-auto max-[620px]:h-[68%] max-[620px]:w-full max-[620px]:rounded-t-[20px] max-[620px]:shadow-[0_-14px_40px_#000a]"
      id={p.id}
      role="dialog"
      aria-label={p.titulo}
      tabIndex={-1}
      hidden={!p.abierto}
    >
      <header className="flex items-center justify-between gap-3 px-5 pt-3.5 pb-3">
        <h2 className="text-moon">{p.titulo}</h2>
        <Button
          type="button"
          variant="borde"
          size="pildora-icon"
          className="size-11"
          aria-label={`Cerrar ${p.titulo.toLowerCase()}`}
          onClick={() => cerrar(p.id)}
        >
          <X aria-hidden />
        </Button>
      </header>
      {p.children}
    </aside>
  );
}
