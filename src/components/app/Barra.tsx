"use client";

/*
 * La barra con los botones de la banda y las herramientas, al pie del bloque
 * fijo de abajo (ver Muelle.tsx). Una sola acción principal (Empezar, en coral); las
 * del modo son secundarias y las herramientas, con borde. La tablatura se
 * prende y se apaga en el renglón de arriba, junto a ella.
 */
import {
  CircleHelp,
  Metronome,
  Mic,
  Play,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { alternarAyuda } from "@/components/ayuda/abrir";
import { Button, buttonVariants } from "@/components/ui/button";
import { useMicrofono } from "@/estado/microfono";
import { alternarPanel, usePantalla, type PanelId } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import { AMano } from "./AMano";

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
  { id: "bh", nombre: "Ayuda", corto: "Ayuda", icono: <CircleHelp /> },
  {
    id: "bs",
    nombre: "Ajustes",
    corto: "Ajustes",
    icono: <SlidersHorizontal />,
  },
] as const;

const PANELES: Partial<Record<string, PanelId>> = {
  bt: "pt1",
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
  const modo = useZapada((s) => s.mode);
  const clic = useZapada((s) => s.clic);
  // lo que cambia el ancho de los controles a mano (ver AMano.tsx)
  const dif = useZapada((s) => s.dif + ":" + s.lvl + ":" + s.df.n);
  const ancho = useZapada((s) => String(s.bpm).length);

  // las herramientas llevan su nombre si entra en la fila, en cualquier modo;
  // si no, solo el ícono, y el nombre aparece al pasar el mouse o al enfocarlas
  const {
    raiz,
    play,
    medio,
    medida,
    cabe: conTexto,
    apretada,
  } = useConTexto([modo, demo, otra, repetir, dif, ancho]);

  return (
    <div
      id="bar"
      ref={raiz}
      role="group"
      aria-label="Botones"
      className={cn(
        "relative in flex items-center gap-2.5 py-2.5 max-[940px]:flex-wrap max-[620px]:gap-y-2 max-[620px]:py-2 baja:flex-nowrap",
        // no entra en una fila (aunque la pantalla sea ancha): dos filas,
        // como en una pantalla angosta
        apretada && "flex-wrap gap-y-2",
      )}
    >
      <Button
        ref={play}
        type="button"
        id="play"
        variant="coral"
        size="pildora-lg"
        className={cn(
          "max-[940px]:order-[-2] max-[620px]:min-w-0 max-[620px]:px-4",
          apretada && "order-[-2]",
        )}
        onClick={() => acciones.tocar()}
      >
        {tocar == "Empezar" && <Play className="fill-current" />}
        {tocar == "Parar" && <Square className="fill-current" />}
        {tocar}
      </Button>
      {/* en pantallas angostas, Empezar y las herramientas van en la primera
            fila y estos en la segunda, que se desplaza si no entran */}
      <div
        ref={medio}
        className={cn(
          "flex items-center gap-2.5 max-[940px]:-m-1 max-[940px]:basis-[calc(100%+8px)] max-[940px]:[scrollbar-width:none] max-[940px]:overflow-x-auto max-[940px]:p-1 baja:order-none baja:flex-1 baja:basis-0",
          apretada &&
            "-m-1 basis-[calc(100%+8px)] [scrollbar-width:none] overflow-x-auto p-1",
        )}
      >
        {/* tempo, nivel y mástil: primero, así en el celular se ven sin
            desplazar la fila */}
        <AMano />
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
      </div>
      <div
        id="tools"
        className={cn(
          "ml-auto flex gap-2 max-[940px]:order-[-1] max-[620px]:gap-1.5 baja:order-1",
          apretada && "order-[-1]",
        )}
      >
        {HERRAMIENTAS.map(({ id, nombre, corto, icono }) => {
          const p = PANELES[id];
          return (
            <Button
              key={id}
              type="button"
              id={id}
              aria-label={nombre}
              variant="borde"
              size="pildora"
              className={cn(
                "group relative",
                !conTexto && "size-12 px-0 max-[620px]:size-11",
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
              {!conTexto && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-0 bottom-full z-10 mb-2 rounded-md bg-deep px-2.5 py-1 text-sm font-medium text-ink opacity-0 shadow-lg ring-1 ring-line transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {nombre}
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
 * ¿Entra todo en una fila y, si entra, las herramientas con su nombre? Se suma
 * lo que ocupan Empezar, los controles a mano y los botones del modo, y las
 * herramientas (solo íconos, o con nombre), y se compara con el ancho de la
 * barra. Si no entra en una fila (`apretada`), los del medio van abajo, como
 * en una pantalla angosta. Se vuelve a medir al cambiar el ancho o los
 * botones (`cambios`).
 */
function useConTexto(cambios: unknown[]) {
  const raiz = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const medio = useRef<HTMLDivElement>(null);
  const medida = useRef<HTMLDivElement>(null);
  const [cabe, setCabe] = useState(false);
  const [apretada, setApretada] = useState(false);
  const medir = useRef(() => {});
  useLayoutEffect(() => {
    medir.current = () => {
      const b = raiz.current;
      if (!b || !play.current || !medio.current || !medida.current) return;
      const css = getComputedStyle(b);
      const ancho =
        b.clientWidth -
        parseFloat(css.paddingLeft) -
        parseFloat(css.paddingRight);
      const hueco = parseFloat(css.columnGap) || 0;
      // lo que ocupan los del medio, aunque estén en otra fila
      const g = parseFloat(getComputedStyle(medio.current).columnGap) || 0;
      let delMedio = 0;
      for (const h of medio.current.children)
        delMedio += (h as HTMLElement).offsetWidth + g;
      const herramientas = medida.current.children.length;
      const soloIconos = herramientas * 48 + (herramientas - 1) * 8;
      const juntos = play.current.offsetWidth + hueco + delMedio + hueco;
      const ap = juntos + soloIconos > ancho;
      setApretada(ap);
      // en dos filas (por ser angosta o por no entrar), los del medio van
      // abajo y las herramientas comparten la fila con Empezar; en una
      // pantalla baja siempre van en una fila, con los del medio desplazables
      const enDos =
        (ap || matchMedia("(max-width: 940px)").matches) &&
        !matchMedia("(max-height: 560px)").matches;
      const usado = enDos ? play.current.offsetWidth + hueco : juntos;
      setCabe(usado + medida.current.offsetWidth <= ancho);
    };
    const ro = new ResizeObserver(() => medir.current());
    ro.observe(raiz.current!);
    return () => ro.disconnect();
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => medir.current(), cambios);
  return { raiz, play, medio, medida, cabe, apretada };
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
