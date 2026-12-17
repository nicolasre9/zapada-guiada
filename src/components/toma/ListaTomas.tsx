"use client";

/*
 * Las tomas guardadas (en Libre): lo que se grabó con el botón Grabar.
 * Por ahora se ven y se borran; abrirlas, escucharlas y editarlas viene después.
 */
import { useState } from "react";

import { Nota } from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import type { Toma } from "@/core";
import { borrarToma, useTomas } from "@/estado/tomas";

const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n == 1 ? uno : varios}`;

/** "12 notas · 4 compases · 90 bpm · con clic". */
export const detalleDeToma = (t: Toma) =>
  [
    plural(t.notas.length, "nota", "notas"),
    plural(t.compases, "compás", "compases"),
    `${Math.round(t.bpm)} bpm`,
    t.acomp == "clic" ? "con clic" : "con la banda",
  ].join(" · ");

export function ListaTomas() {
  const lista = useTomas((s) => s.lista);
  return (
    <div>
      <h2 className="font-display text-[22px] leading-tight font-normal">
        Tomas
      </h2>
      {lista.length ? (
        <ul className="mt-2">
          {lista.map((t) => (
            <FilaToma key={t.id} toma={t} />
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

function FilaToma({ toma }: { toma: Toma }) {
  const [seguro, setSeguro] = useState(false);
  const fecha = new Date(toma.creada).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
  return (
    <li className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line py-2">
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
        <Button
          type="button"
          variant="borde"
          size="pildora"
          aria-label={`Borrar ${toma.n}`}
          onClick={() => setSeguro(true)}
        >
          Borrar
        </Button>
      )}
    </li>
  );
}
