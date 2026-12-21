"use client";

/*
 * Las tomas (en Libre): las que se tocaron y no se guardaron, y las guardadas. Arriba,
 * la abierta (src/components/toma/VistaToma); en la lista, abrir y borrar.
 * Avisa si el navegador no tiene lugar y cuántas quedan cerca del tope.
 */
import { useEffect, useRef, useState } from "react";

import { Nota } from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import type { Toma } from "@/core";
import { acciones } from "@/estado/puente";
import { useRegistro } from "@/estado/registro";
import { abrirToma, tiendaToma, useToma } from "@/estado/toma";
import { MAX_TOMAS, borrarToma, useTomas } from "@/estado/tomas";
import { cn } from "@/lib/utils";

import { detalleDeToma } from "./textos";
import { VistaToma } from "./VistaToma";

/**
 * Lleva a la lista de tomas (que está debajo del mástil) y le pasa el foco;
 * con un id, además abre esa toma.
 */
export function irATomas(id?: string | null) {
  if (id && tiendaToma.getState().abierta != id) abrirToma(id);
  const titulo = document.getElementById("tm-lista");
  if (!titulo) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  titulo.scrollIntoView({
    block: "start",
    behavior: quieto ? "auto" : "smooth",
  });
  titulo.focus({ preventScroll: true });
}

export function ListaTomas() {
  const lista = useTomas((s) => s.lista);
  const abierta = useToma((s) => s.abierta);
  const sinGuardar = useTomas((s) => s.sinGuardar);
  /** Desde cuántas se muestra la cuenta. */
  const cerca = lista.length >= MAX_TOMAS - 10;
  // si se borró, no se muestra
  const vista = lista.find((t) => t.id == abierta);
  return (
    <div>
      <h2
        id="tm-lista"
        tabIndex={-1}
        className="font-display text-[22px] leading-tight font-normal outline-none"
      >
        Tomas
      </h2>
      {sinGuardar && (
        <p
          role="alert"
          className="mt-2 rounded-xl bg-coral/15 px-3 py-2 text-[15px] font-semibold"
        >
          El navegador no tiene más lugar: los últimos cambios se ven, pero se
          pierden si cerrás la página. Borrá alguna toma para que se guarden.
        </p>
      )}
      {cerca && (
        <Nota className="mt-1">
          {lista.length >= MAX_TOMAS
            ? `Llegaste al tope de ${MAX_TOMAS} tomas: borrá alguna para guardar otra.`
            : `${lista.length} de ${MAX_TOMAS} tomas.`}
        </Nota>
      )}
      {vista && <VistaToma toma={vista} />}
      <SinGuardar />
      {lista.length ? (
        <ul className="mt-2">
          {lista.map((t) => (
            <FilaToma key={t.id} toma={t} abierta={t.id == abierta} />
          ))}
        </ul>
      ) : (
        <Nota className="mt-1">
          Todavía no guardaste ninguna. Todo lo que tocás en el mástil o en tu
          guitarra (con el micrófono), y lo que improvisa la página, se va
          anotando solo: si te gusta, apretá Guardar toma.
        </Nota>
      )}
    </div>
  );
}

/** Lo de antes que quedó sin guardar: por si te arrepentiste. */
function SinGuardar() {
  const anteriores = useRegistro((s) => s.anteriores);
  const suena = useToma((s) => s.suena);
  if (!anteriores.length) return null;
  return (
    <section aria-labelledby="tm-sin" className="mt-3">
      <h3 id="tm-sin" className="text-[17px] font-semibold">
        Sin guardar
      </h3>
      <Nota>Lo último que tocaste antes. Se pierde al cerrar la página.</Nota>
      <ul className="mt-1">
        {anteriores.map((t) => {
          const hora = new Date(t.creada).toLocaleTimeString("es-AR", {
            hour: "2-digit",
            minute: "2-digit",
          });
          return (
            <li
              key={t.id}
              className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line py-2"
            >
              <div className="min-w-0 flex-1">
                <b className="block truncate">
                  {t.n}, {hora}
                </b>
                <span className="text-[15px] text-soft">
                  {detalleDeToma(t)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="campo"
                  size="pildora"
                  aria-label={`${suena == t.id ? "Parar" : "Escuchar"} ${t.n}, ${hora}`}
                  onClick={() =>
                    suena == t.id
                      ? acciones.pararToma()
                      : acciones.escucharToma(t.id, false)
                  }
                >
                  {suena == t.id ? "Parar" : "Escuchar"}
                </Button>
                <Button
                  type="button"
                  variant="campo"
                  size="pildora"
                  aria-label={`Guardar ${t.n}, ${hora}`}
                  onClick={() => acciones.guardarRegistro(t.id)}
                >
                  Guardar
                </Button>
                <Button
                  type="button"
                  variant="borde"
                  size="pildora"
                  aria-label={`Descartar ${t.n}, ${hora}`}
                  onClick={() => acciones.descartarRegistro(t.id)}
                >
                  Descartar
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FilaToma({ toma, abierta }: { toma: Toma; abierta: boolean }) {
  const [seguro, setSeguro] = useState(false);
  // el foco no se pierde: al preguntar va al No; al volver, a Borrar
  const no = useRef<HTMLButtonElement>(null);
  const borrar = useRef<HTMLButtonElement>(null);
  const pregunto = useRef(false);
  useEffect(() => {
    if (seguro) no.current?.focus();
    else if (pregunto.current) borrar.current?.focus();
    pregunto.current = seguro;
  }, [seguro]);
  const abrirOCerrar = () => {
    if (abierta && tiendaToma.getState().suena == toma.id) acciones.pararToma();
    abrirToma(abierta ? null : toma.id);
  };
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
          <span className="text-[15px]" role="status">
            ¿Borrar {toma.n}?
          </span>
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => {
              borrarToma(toma.id);
              document.getElementById("tm-lista")?.focus();
            }}
          >
            Sí, borrar
          </Button>
          <Button
            ref={no}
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
            onClick={abrirOCerrar}
          >
            {abierta ? "Cerrar" : "Abrir"}
          </Button>
          <Button
            ref={borrar}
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
