"use client";

/*
 * Las tomas guardadas (en Libre): lo que se grabó con el botón Grabar. Arriba,
 * la abierta (src/components/toma/VistaToma); en la lista, abrir y borrar.
 */
import { useState } from "react";

import { Nota } from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import type { Toma } from "@/core";
import { abrirToma, useToma } from "@/estado/toma";
import { borrarToma, useTomas } from "@/estado/tomas";
import { cn } from "@/lib/utils";

import { detalleDeToma } from "./textos";
import { VistaToma } from "./VistaToma";

export function ListaTomas() {
  const lista = useTomas((s) => s.lista);
  const abierta = useToma((s) => s.abierta);
  // si se borró, no se muestra
  const vista = lista.find((t) => t.id == abierta);
  return (
    <div>
      <h2 className="font-display text-[22px] leading-tight font-normal">
        Tomas
      </h2>
      {vista && <VistaToma toma={vista} />}
      {lista.length ? (
        <ul className="mt-2">
          {lista.map((t) => (
            <FilaToma key={t.id} toma={t} abierta={t.id == abierta} />
          ))}
        </ul>
      ) : (
        <Nota className="mt-1">
          Todavía no grabaste ninguna. Apretá Grabar y tocá en el mástil, o dejá
          que improvise la página.
        </Nota>
      )}
    </div>
  );
}

function FilaToma({ toma, abierta }: { toma: Toma; abierta: boolean }) {
  const [seguro, setSeguro] = useState(false);
  const fecha = new Date(toma.creada).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
  return (
    <li
      className={cn(
        "flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line py-2",
        abierta && "border-l-4 border-l-moon pl-3",
      )}
    >
      <div className="min-w-0 flex-1">
        <b className="block truncate">{toma.n}</b>
        <span className="text-[15px] text-soft">
          {detalleDeToma(toma)} · {fecha}
        </span>
      </div>
      {seguro ? (
        <div className="flex items-center gap-2">
          <span className="text-[15px]">¿Borrarla?</span>
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => borrarToma(toma.id)}
          >
            Sí, borrar
          </Button>
          <Button
            type="button"
            variant="borde"
            size="pildora"
            onClick={() => setSeguro(false)}
          >
            No
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="campo"
            size="pildora"
            aria-label={`${abierta ? "Cerrar" : "Abrir"} ${toma.n}`}
            aria-expanded={abierta}
            onClick={() => abrirToma(abierta ? null : toma.id)}
          >
            {abierta ? "Cerrar" : "Abrir"}
          </Button>
          <Button
            type="button"
            variant="borde"
            size="pildora"
            aria-label={`Borrar ${toma.n}`}
            onClick={() => setSeguro(true)}
          >
            Borrar
          </Button>
        </div>
      )}
    </li>
  );
}
