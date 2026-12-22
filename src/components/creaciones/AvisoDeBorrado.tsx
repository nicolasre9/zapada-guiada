"use client";

/*
 * "Toma borrada · Deshacer": un rato después de borrar una creación, abajo
 * de todo. Sigue ahí aunque se cierre el panel, y espera mientras se lo mira
 * (con el mouse encima o el foco adentro).
 */
import { Undo2, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { TipoDeCreacion } from "@/estado/creaciones";
import {
  deshacerBorrado,
  olvidarBorrada,
  useBorrada,
  type Borrada,
} from "@/estado/manejar";

const DURA = 10e3;

const BORRADA: Record<TipoDeCreacion, string> = {
  toma: "Toma borrada",
  riff: "Riff borrado",
  cancion: "Canción borrada",
  frase: "Frase borrada",
};

/** Le pasa el foco a la lista: el botón que lo tenía ya no está. */
export const focoEnLaLista = () =>
  requestAnimationFrame(() =>
    document.getElementById("creaciones")?.focus({ preventScroll: true }),
  );

export function AvisoDeBorrado() {
  const borrada = useBorrada();
  return (
    // la región está siempre, para que el lector de pantalla anuncie el aviso
    <div
      role="status"
      className="pointer-events-none fixed right-0 bottom-0 z-30 w-[min(430px,100%)] p-4 pb-[max(16px,env(safe-area-inset-bottom))]"
    >
      {borrada && <Aviso borrada={borrada} />}
    </div>
  );
}

function Aviso({ borrada }: { borrada: Borrada }) {
  const [quieto, setQuieto] = useState(false);
  useEffect(() => {
    if (quieto) return;
    const id = setTimeout(olvidarBorrada, DURA);
    return () => clearTimeout(id);
  }, [borrada, quieto]);
  return (
    <div
      id="borrada"
      className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-field py-2 pr-2 pl-4 shadow-[0_6px_30px_#000a] ring-1 ring-line"
      onPointerEnter={() => setQuieto(true)}
      onPointerLeave={() => setQuieto(false)}
      onFocus={() => setQuieto(true)}
      onBlur={() => setQuieto(false)}
    >
      <p className="min-w-0 flex-1 leading-tight">
        <b className="block font-semibold">{BORRADA[borrada.tipo]}</b>
        <span className="block truncate text-sm text-ink/80">
          {borrada.nombre}
        </span>
      </p>
      <Button
        type="button"
        variant="coral"
        size="pildora"
        onClick={() => {
          deshacerBorrado();
          focoEnLaLista();
        }}
      >
        <Undo2 aria-hidden />
        Deshacer
      </Button>
      <Button
        type="button"
        variant="borde"
        size="pildora-icon"
        className="size-11 ring-0"
        aria-label="Cerrar el aviso"
        onClick={() => {
          olvidarBorrada();
          focoEnLaLista();
        }}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}
