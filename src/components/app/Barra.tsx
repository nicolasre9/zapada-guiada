"use client";

/*
 * Lo que dice la página (debajo del mástil) y la barra con los botones de la
 * banda y las herramientas. Una sola acción principal (Empezar, en coral); las
 * del modo son secundarias y las herramientas, íconos con borde.
 */
import {
  CircleHelp,
  Metronome,
  Mic,
  PanelBottom,
  Play,
  Save,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useMicrofono } from "@/estado/microfono";
import { alternarPanel, usePantalla, type PanelId } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { hayParaGuardar, useRegistro } from "@/estado/registro";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

export function Aviso() {
  const titulo = usePantalla((s) => s.titulo);
  const texto = usePantalla((s) => s.texto);
  return (
    <div id="say" className="bg-deep">
      <div className="in min-h-22 py-3.5" aria-live="polite">
        <b
          id="s1"
          className="block font-display text-2xl leading-tight font-normal text-moon"
        >
          {titulo}
        </b>
        <p id="s2" className="mt-1 max-w-[68ch] text-ink/90">
          {texto}
        </p>
      </div>
    </div>
  );
}

export function Barra() {
  const tocar = usePantalla((s) => s.tocar);
  const demo = usePantalla((s) => s.demo);
  const otra = usePantalla((s) => s.otra);
  const repetir = usePantalla((s) => s.repetir);
  const panel = usePantalla((s) => s.panel);
  const escuchando = useMicrofono((s) => s.escuchando);
  const modo = useZapada((s) => s.mode);
  const flotante = useZapada((s) => s.flo);
  const hayAlgo = useRegistro(hayParaGuardar);
  const clic = useZapada((s) => s.clic);

  // en Libre hay más botones: las herramientas van solo con su ícono, para que
  // todo entre en una fila
  const soloIconos = modo == "libre";
  const herramienta = (
    id: string,
    nombre: string,
    icono: ReactNode,
    p: { panel: PanelId } | { pulsado: boolean; onClick(): void },
  ) => (
    <Button
      type="button"
      id={id}
      variant="borde"
      size="pildora"
      title={nombre}
      className={cn(
        "max-[1230px]:size-12 max-[1230px]:px-0 max-[620px]:size-11",
        soloIconos && "size-12 px-0",
      )}
      {...("panel" in p
        ? {
            "aria-expanded": panel == p.panel,
            "aria-controls": p.panel,
            onClick: () => alternarPanel(p.panel),
          }
        : { "aria-pressed": p.pulsado, onClick: p.onClick })}
    >
      {icono}
      <span className={soloIconos ? "sr-only" : "max-[1230px]:sr-only"}>
        {nombre}
      </span>
    </Button>
  );

  return (
    <div id="bar" className="sticky top-0 z-3 bg-sea max-[700px]:static">
      <div className="in flex flex-wrap items-center gap-2.5 py-2.5">
        <Button
          type="button"
          id="play"
          variant="coral"
          size="pildora-lg"
          className="max-[940px]:order-[-2] max-[620px]:min-w-0 max-[620px]:px-4"
          onClick={() => acciones.tocar()}
        >
          {tocar == "Empezar" && <Play className="fill-current" />}
          {tocar == "Parar" && <Square className="fill-current" />}
          {tocar}
        </Button>
        {demo.visible && (
          <Button
            type="button"
            id="demo"
            variant="campo"
            size="pildora"
            aria-pressed={!!demo.activo}
            onClick={() => acciones.demo()}
          >
            {demo.texto}
          </Button>
        )}
        {otra.visible && (
          <Button
            type="button"
            id="next"
            variant="campo"
            size="pildora"
            onClick={() => acciones.otra()}
          >
            {otra.texto}
          </Button>
        )}
        {repetir.visible && (
          <Button
            type="button"
            id="hold"
            variant="campo"
            size="pildora"
            aria-pressed={!!repetir.activo}
            onClick={() => acciones.repetir()}
          >
            {repetir.texto}
          </Button>
        )}
        {modo == "libre" && (
          <>
            {/* con la tablatura flotante, el botón está ahí */}
            {!flotante && (
              <Button
                type="button"
                id="rec"
                variant="campo"
                size="pildora"
                disabled={!hayAlgo}
                title="Guarda lo que vienen tocando vos y la página"
                onClick={() => acciones.guardarRegistro()}
              >
                <Save />
                Guardar toma
              </Button>
            )}
            <Button
              type="button"
              id="clic"
              variant="borde"
              size="pildora"
              aria-pressed={clic}
              onClick={() => cambiar({ clic: !clic })}
            >
              <Metronome />
              Solo clic
            </Button>
          </>
        )}
        {(modo == "libre" || modo == "preg" || modo == "solo") && (
          <Button
            type="button"
            id="flo"
            variant="borde"
            size="pildora"
            title="Tablatura siempre a la vista"
            className="max-[1230px]:size-11 max-[1230px]:px-0"
            aria-pressed={flotante}
            onClick={() => cambiar({ flo: !flotante })}
          >
            <PanelBottom />
            <span className="max-[1230px]:sr-only">Tablatura</span>
          </Button>
        )}
        {(modo == "base" || modo == "riff") && (
          <Button
            type="button"
            id="zap"
            variant="borde"
            size="pildora"
            onClick={() => acciones.zapar()}
          >
            Zapar encima
          </Button>
        )}
        <div
          id="tools"
          className="ml-auto flex gap-2 max-[940px]:order-[-1] max-[620px]:gap-1.5"
        >
          {herramienta("bm", "Escucharme", <Mic />, {
            pulsado: escuchando,
            onClick: () => acciones.alternarMicrofono(),
          })}
          {herramienta(
            "bt",
            "Afinador",
            <Icono>
              <path d="M8 3v6a4 4 0 0 0 8 0V3M12 13v8" />
            </Icono>,
            { panel: "pt1" },
          )}
          {herramienta("bh", "Ayuda", <CircleHelp />, { panel: "ph1" })}
          {herramienta("bs", "Ajustes", <SlidersHorizontal />, {
            panel: "ps1",
          })}
        </div>
        {/* en pantallas angostas, Empezar y las herramientas van en la primera fila */}
        <span
          aria-hidden="true"
          className="hidden h-0 basis-full max-[940px]:order-[-1] max-[940px]:-mt-2.5 max-[940px]:block"
        />
      </div>
    </div>
  );
}

/** El diapasón del afinador (lucide no tiene uno). */
function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
