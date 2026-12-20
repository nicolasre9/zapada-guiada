"use client";

/*
 * La barra con los botones de la banda y las herramientas, al pie del bloque
 * fijo de abajo (ver Muelle.tsx). Una sola acción principal (Empezar, en coral); las
 * del modo son secundarias y las herramientas, íconos con borde.
 */
import {
  CircleHelp,
  Metronome,
  Mic,
  PanelBottom,
  Play,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import type { ReactNode } from "react";

import { alternarAyuda } from "@/components/ayuda/abrir";
import { Button } from "@/components/ui/button";
import { useMicrofono } from "@/estado/microfono";
import { alternarPanel, usePantalla, type PanelId } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

/** Los interruptores llevan un punto: hueco apagado, lleno prendido. Así no
 * se confunden con las acciones, que hacen algo una vez. */
const INTERRUPTOR =
  "before:size-2.5 before:flex-none before:rounded-full before:ring-2 before:ring-current before:content-[''] aria-pressed:before:bg-current";

export function Barra() {
  const tocar = usePantalla((s) => s.tocar);
  const demo = usePantalla((s) => s.demo);
  const otra = usePantalla((s) => s.otra);
  const repetir = usePantalla((s) => s.repetir);
  const panel = usePantalla((s) => s.panel);
  const escuchando = useMicrofono((s) => s.escuchando);
  const modo = useZapada((s) => s.mode);
  const flotante = useZapada((s) => s.flo);
  const clic = useZapada((s) => s.clic);

  // en Libre y en Frases hay más botones: las herramientas van solo con su ícono, para que
  // todo entre en una fila
  const soloIconos = modo == "libre" || modo == "preg";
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
            onClick: () =>
              p.panel == "ph1" ? alternarAyuda() : alternarPanel(p.panel),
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
    <div
      id="bar"
      role="group"
      aria-label="Botones"
      className="in flex items-center gap-2.5 py-2.5 max-[940px]:flex-wrap max-[620px]:gap-y-2 max-[620px]:py-2 baja:flex-nowrap"
    >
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
      {/* en pantallas angostas, Empezar y las herramientas van en la primera
            fila y estos en la segunda, que se desplaza si no entran */}
      <div className="flex items-center gap-2.5 max-[940px]:-m-1 max-[940px]:basis-[calc(100%+8px)] max-[940px]:[scrollbar-width:none] max-[940px]:overflow-x-auto max-[940px]:p-1 baja:order-none baja:flex-1 baja:basis-0">
        {demo.visible && (
          <Button
            type="button"
            id="demo"
            variant="campo"
            size="pildora"
            className={INTERRUPTOR}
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
            className={INTERRUPTOR}
            aria-pressed={!!repetir.activo}
            onClick={() => acciones.repetir()}
          >
            {repetir.texto}
          </Button>
        )}
        {modo == "libre" && (
          <>
            <Button
              type="button"
              id="clic"
              variant="borde"
              size="pildora"
              aria-pressed={clic}
              onClick={() => cambiar({ clic: !clic })}
            >
              <Metronome />
              Metrónomo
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
      </div>
      <div
        id="tools"
        className="ml-auto flex gap-2 max-[940px]:order-[-1] max-[620px]:gap-1.5 baja:order-1"
      >
        {herramienta("bm", "Escuchar mi guitarra", <Mic />, {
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
