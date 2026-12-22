"use client";

/*
 * La barra con los botones de la banda y las herramientas, al pie del bloque
 * fijo de abajo (ver Muelle.tsx). Una sola acción principal (Empezar, en coral); las
 * del modo son secundarias y las herramientas, con borde. La tablatura se
 * prende y se apaga en el renglón de arriba, junto a ella.
 *
 * Los lugares son fijos: Empezar, el tempo y las herramientas en una fila,
 * iguales en todos los modos; lo propio de cada modo va en otra, arriba. En
 * una pantalla compacta es una sola fila y lo del medio va en Más.
 */
import {
  CircleHelp,
  Library,
  Ellipsis,
  Minimize2,
  Metronome,
  Mic,
  Play,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import { Popover } from "radix-ui";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { alternarAyuda } from "@/components/ayuda/abrir";
import { LineaSolo } from "@/components/solo/LineaSolo";
import { Button, buttonVariants } from "@/components/ui/button";
import { textoDeLaEntrada, useMicrofono } from "@/estado/microfono";
import {
  alternarPanel,
  tiendaPantalla,
  usePantalla,
  type PanelId,
} from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";
import { useMedia } from "@/lib/pantalla";
import { cn } from "@/lib/utils";

import { NivelYMastil, Tempo } from "./AMano";

/** Los interruptores llevan un punto: hueco apagado, lleno prendido. Así no
 * se confunden con las acciones, que hacen algo una vez. */
const INTERRUPTOR =
  "before:size-2.5 before:flex-none before:rounded-full before:ring-2 before:ring-current before:content-[''] aria-pressed:before:bg-current";

/** Las cuatro herramientas, siempre en el mismo lugar. `corto` es lo que
 * se lee en la barra, para que entre; el nombre completo queda para los
 * lectores de pantalla y la etiqueta. */
const HERRAMIENTAS = [
  {
    id: "bm",
    nombre: "Escuchar mi guitarra",
    corto: "Mi guitarra",
    icono: <Mic />,
  },
  { id: "bt", nombre: "Afinador", corto: "Afinador", icono: <Diapason /> },
  {
    id: "bl",
    nombre: "Mis creaciones",
    corto: "Creaciones",
    icono: <Library />,
  },
  { id: "bh", nombre: "Ayuda", corto: "Ayuda", icono: <CircleHelp /> },
  {
    id: "bs",
    nombre: "Ajustes",
    corto: "Ajustes",
    icono: <SlidersHorizontal />,
  },
] as const;

/**
 * Las herramientas que, en un celular de 420 px o menos, pasan de la barra a
 * la hoja de Más: con las cinco, a 360 px Ajustes quedaba afuera.
 */
const EN_MAS = new Set<string>(["bt", "bl"]);

const PANELES: Partial<Record<string, PanelId>> = {
  bt: "pt1",
  bl: "pm1",
  bh: "ph1",
  bs: "ps1",
};

export function Barra() {
  const tocar = usePantalla((s) => s.tocar);
  const demo = usePantalla((s) => s.demo);
  const otra = usePantalla((s) => s.otra);
  const repetir = usePantalla((s) => s.repetir);
  const panel = usePantalla((s) => s.panel);
  const escuchando = useMicrofono((s) => s.escuchando);
  // en qué anda la entrada, sin abrir Ajustes: un punto y, al lado, la nota oída
  const fase = useMicrofono((s) => s.fase);
  const baja = useMicrofono((s) => s.baja);
  const ultima = useMicrofono((s) => s.ultima);
  const entrada = textoDeLaEntrada({ fase, baja, ultima });
  const modo = useZapada((s) => s.mode);
  const clic = useZapada((s) => s.clic);
  const compacta = useMedia(COMPACTA);
  // en concentración: Empezar y la salida, nada más
  const foco = usePantalla((s) => s.foco);

  // las herramientas llevan su nombre si entra; si no, solo el ícono, y el
  // nombre aparece al pasar el mouse o al enfocarlas
  const { raiz, fijo, medida, cabe: conTexto } = useConTexto(compacta, foco);

  // lo propio del modo, después del nivel y el mástil
  const controles = (
    <>
      <NivelYMastil />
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
    </>
  );

  return (
    <div
      id="bar"
      ref={raiz}
      data-compacta={compacta || undefined}
      role="group"
      aria-label="Botones"
      className={cn(
        // a 360 px tiene que entrar todo: menos aire a los costados y entre grupos
        "relative in flex items-center gap-2.5 py-2.5 max-[620px]:gap-2 max-[620px]:py-2 max-[400px]:gap-1.5 max-[400px]:px-3",
        !compacta && !foco && "flex-wrap gap-y-2",
      )}
    >
      {!compacta && !foco && (
        // en una ventana angosta se desplaza
        <div
          id="delmodo"
          role="group"
          aria-label="Del modo"
          className="-m-1 flex basis-[calc(100%+8px)] [scrollbar-width:none] items-center gap-2.5 overflow-x-auto p-1"
        >
          {controles}
          {modo == "solo" && <LineaSolo enLaBarra />}
        </div>
      )}
      <div ref={fijo} className="flex flex-none items-center gap-2.5">
        <Button
          type="button"
          id="play"
          variant="coral"
          size="pildora-lg"
          // un ancho para Empezar y Parar: al arrancar no se corre lo de al lado
          className="w-[150px] px-4 max-[620px]:w-auto max-[620px]:min-w-0 max-[400px]:px-3.5 max-[400px]:text-base max-[400px]:[&>svg]:hidden"
          onClick={() => acciones.tocar()}
        >
          {tocar == "Empezar" && <Play className="fill-current" />}
          {tocar == "Parar" && <Square className="fill-current" />}
          {tocar}
        </Button>
        {!compacta && !foco && <Tempo />}
      </div>
      {foco ? (
        <div className="ml-auto flex">
          <Button
            type="button"
            id="salir"
            variant="borde"
            size="pildora"
            title="Salir del modo concentración (Esc)"
            onClick={() => tiendaPantalla.setState({ foco: false })}
          >
            <Minimize2 aria-hidden />
            Salir de concentración
          </Button>
        </div>
      ) : (
        compacta && (
          // en el celular, la tableta o acostado: todo lo del medio va en Más
          <Mas>
            <Tempo />
            {controles}
            <EnMas panel={panel} />
          </Mas>
        )
      )}
      <div
        id="tools"
        hidden={foco}
        className={cn(
          "ml-auto flex gap-2 max-[620px]:gap-1.5 max-[400px]:gap-1",
          foco && "hidden",
        )}
      >
        {HERRAMIENTAS.map(({ id, nombre, corto, icono }) => {
          const p = PANELES[id];
          // la entrada de la guitarra dice en qué anda (y lo lee el lector)
          const etiqueta = !p && entrada ? `${nombre}. ${entrada}` : nombre;
          return (
            <Button
              key={id}
              type="button"
              id={id}
              aria-label={etiqueta}
              variant="borde"
              size="pildora"
              className={cn(
                "group relative",
                !conTexto && "size-12 px-0 max-[620px]:size-11",
                // en un celular angosto no entran: van en Más (ver EnMas)
                compacta && EN_MAS.has(id) && "max-[420px]:hidden",
              )}
              {...(p
                ? {
                    "aria-expanded": panel == p,
                    "aria-controls": p,
                    onClick: () =>
                      p == "ph1" ? alternarAyuda() : alternarPanel(p),
                  }
                : {
                    "aria-pressed": escuchando,
                    onClick: () => acciones.alternarMicrofono(),
                  })}
            >
              {icono}
              {conTexto && <span>{corto}</span>}
              {!p && (
                <EstadoDeLaEntrada fase={fase} baja={baja} ultima={ultima} />
              )}
              {(!conTexto || (!p && entrada)) && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-0 bottom-full z-10 mb-2 rounded-md bg-deep px-2.5 py-1 text-sm font-medium whitespace-nowrap text-ink opacity-0 shadow-lg ring-1 ring-line transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {!p && entrada ? (conTexto ? entrada : etiqueta) : nombre}
                </span>
              )}
            </Button>
          );
        })}
      </div>
      {/* las herramientas con su nombre, invisibles: lo que ocuparían */}
      <div
        ref={medida}
        aria-hidden
        inert
        className="pointer-events-none invisible absolute top-0 left-0 flex gap-2"
      >
        {HERRAMIENTAS.map(({ id, corto, icono }) => (
          <span
            key={id}
            className={buttonVariants({ variant: "borde", size: "pildora" })}
          >
            {icono}
            {corto}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * El estado de la entrada sobre el botón de la guitarra, sin cambiar su
 * ancho: un punto (titila pidiendo permiso, ámbar con la señal muy baja,
 * coral con error) o, escuchando, la última nota que se oyó.
 */
function EstadoDeLaEntrada({
  fase,
  baja,
  ultima,
}: {
  fase: string;
  baja: boolean;
  ultima: string;
}) {
  if (fase == "apagado") return null;
  const nota = fase == "escuchando" && !baja && ultima;
  return (
    <span
      aria-hidden
      data-fase={baja ? "baja" : fase}
      className={cn(
        "pointer-events-none absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[11px] leading-none font-bold ring-2 ring-deep",
        fase == "pidiendo" && "animate-pulse bg-moon text-deep",
        fase == "error" && "bg-coral text-deep",
        fase == "escuchando" &&
          (baja ? "bg-moon text-deep" : "bg-aqua text-deep"),
      )}
    >
      {fase == "error" ? "!" : nota || ""}
    </span>
  );
}

/**
 * ¿Entran las herramientas con su nombre? Se compara lo que ocupan con lo que
 * dejan libre Empezar y el tempo, que miden lo mismo en todos los modos: así
 * depende solo del ancho de la ventana.
 */
function useConTexto(compacta: boolean, foco: boolean) {
  const raiz = useRef<HTMLDivElement>(null);
  const fijo = useRef<HTMLDivElement>(null);
  const medida = useRef<HTMLDivElement>(null);
  const [cabe, setCabe] = useState(false);
  useLayoutEffect(() => {
    const b = raiz.current!;
    const medir = () => {
      if (!fijo.current || !medida.current) return;
      const css = getComputedStyle(b);
      const ancho =
        b.clientWidth -
        parseFloat(css.paddingLeft) -
        parseFloat(css.paddingRight);
      const hueco = parseFloat(css.columnGap) || 0;
      setCabe(
        !compacta &&
          fijo.current.offsetWidth + hueco + medida.current.offsetWidth <=
            ancho,
      );
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(b);
    return () => ro.disconnect();
  }, [compacta, foco]);
  return { raiz, fijo, medida, cabe };
}

/** El diapasón del afinador (lucide no tiene uno). */
function Diapason(): ReactNode {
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
      <path d="M8 3v6a4 4 0 0 0 8 0V3M12 13v8" />
    </svg>
  );
}

/** Pantalla angosta (hasta 940 px) o baja (teléfono acostado). */
export const COMPACTA = "(max-width: 940px), (max-height: 560px)";

/**
 * En la hoja de Más, solo en un celular de 420 px o menos: las herramientas
 * que no entran en la barra, con su nombre. Abrir una cierra la hoja.
 */
function EnMas({ panel }: { panel: PanelId | null }) {
  return (
    <div className="hidden w-full gap-2.5 border-t border-line pt-2.5 max-[420px]:flex">
      {HERRAMIENTAS.filter((h) => EN_MAS.has(h.id)).map(
        ({ id, nombre, icono }) => {
          const p = PANELES[id]!;
          return (
            <Popover.Close key={id} asChild>
              <Button
                type="button"
                variant="borde"
                size="pildora"
                aria-expanded={panel == p}
                aria-controls={p}
                onClick={() => alternarPanel(p)}
              >
                {icono}
                {nombre}
              </Button>
            </Popover.Close>
          );
        },
      )}
    </div>
  );
}

/**
 * En una pantalla compacta: el botón Más abre, desde abajo, una hoja con el
 * tempo, el nivel, el mástil y los botones del modo. Queda abierta mientras
 * se usa (para ver qué se prendió); se cierra tocando afuera, con Escape o
 * con el mismo botón.
 */
function Mas({ children }: { children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          type="button"
          id="mas"
          variant="borde"
          size="pildora"
          className="max-[400px]:w-11 max-[400px]:px-0"
        >
          <Ellipsis aria-hidden />
          <span className="max-[400px]:sr-only">Más</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="center"
          sideOffset={10}
          collisionPadding={8}
          aria-label="Más controles"
          className="z-30 flex w-[min(600px,calc(100vw-16px))] flex-wrap items-center gap-2.5 rounded-2xl bg-deep p-3.5 shadow-[0_-10px_40px_#000a] ring-1 ring-line"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
