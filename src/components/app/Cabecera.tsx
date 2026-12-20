"use client";

/*
 * Arriba de todo, sobre el cielo del mástil: la canción, el acorde que suena
 * y el que sigue, los modos y los cuatro compases a la vista.
 *
 * En una pantalla compacta (celular parado o acostado) la cabecera es una
 * grilla: la canción y el acorde a la izquierda, el modo en un selector
 * compacto a la derecha, y abajo los compases y la leyenda (o la consigna).
 * Para eso los dos bloques de la pantalla grande (#hl y #hr) se disuelven
 * (`contents`) y sus partes se ubican en la grilla.
 */
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { amanecerDe } from "@/components/mastil/mar";
import { cn } from "@/lib/utils";
import { tiendaPantalla, usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada, type Modo } from "@/estado/zapada";

import { Leyenda } from "./Leyenda";
import { Consigna } from "./SobreElMastil";

/** Opacidad del velo con el amanecer pleno. */
const VELO = 0.55;

const MODOS = [
  ["libre", "Libre"],
  ["preg", "Frases"],
  ["solo", "Solo"],
  ["riff", "Riffs"],
  ["base", "Canción"],
] as const;

/** Lo que tapa el velo: todo lo de la cabecera menos la consigna. */
const CON_VELO = "#hl > *, #mode, #modo, #bars";

export function Cabecera() {
  const cancion = usePantalla((s) => s.cancion);
  const acorde = usePantalla((s) => s.acorde);
  const despues = usePantalla((s) => s.despues);
  const posicion = usePantalla((s) => s.posicion);
  const modo = useZapada((s) => s.mode);
  const velo = VELO * amanecerDe(useZapada((s) => s.luces.length));
  // en Canción y Riffs el mástil es una franja: no hay lugar para la posición
  const conPosicion = modo != "base" && modo != "riff";
  const flotante = useZapada((s) => s.flo);
  const leyenda = useZapada((s) => s.ley) && conPosicion;
  // en una pantalla compacta, con la banda sonando, la consigna ocupa ese lugar
  const hayConsigna = usePantalla((s) => !!s.consigna);
  // el velo va aparte, debajo de las notas del mástil, y la cabecera encima
  // de ellas; cubre la franja del texto, sin la consigna
  const caja = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState(0);
  useLayoutEffect(() => {
    const el = caja.current!;
    const medir = () => {
      const arriba = el.getBoundingClientRect().top;
      let abajo = 0;
      for (const h of el.querySelectorAll(CON_VELO)) {
        const r = h.getBoundingClientRect();
        if (r.height) abajo = Math.max(abajo, r.bottom);
      }
      const a = Math.round(abajo - arriba);
      setAlto(a);
      // el mástil lo usa para no meter la 1ª cuerda debajo de la cabecera
      if (tiendaPantalla.getState().cabecera !== a)
        tiendaPantalla.setState({ cabecera: a });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    for (const h of el.querySelectorAll(CON_VELO)) ro.observe(h);
    return () => ro.disconnect();
  }, []);
  return (
    <>
      {/* el velo: con cada frase el cielo se aclara y la cabecera se leería
          cada vez peor. Oscurece la franja del texto, de borde a borde, y se
          desvanece antes del horizonte, donde sigue el amanecer. En el
          celular la cabecera llega más cerca del sol: un poco más oscuro.
          Va debajo de las notas (z 10 a 20) y sobre el dibujo del mar */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-1 [--k:1] max-[620px]:[--k:1.35]"
        style={
          {
            "--velo": velo,
            height: alto ? alto + 12 : undefined,
            background:
              "linear-gradient(to bottom, rgb(12 23 25 / calc(var(--velo) * var(--k) * 0.75)), rgb(12 23 25 / calc(var(--velo) * var(--k))) calc(100% - 12px), rgb(12 23 25 / 0))",
          } as CSSProperties
        }
      />
      <div
        id="hd"
        ref={caja}
        className={cn(
          "pointer-events-none relative z-30 in flex justify-between gap-4 pt-3.5",
          // celular parado: canción y acorde | modo; abajo, compases y leyenda
          "max-[620px]:grid max-[620px]:grid-cols-[minmax(0,1fr)_auto] max-[620px]:gap-x-3 max-[620px]:gap-y-1 max-[620px]:pt-2",
          // acostado: canción y acorde | compases | modo; abajo, la leyenda
          "apaisada:grid apaisada:grid-cols-[auto_minmax(0,1fr)_auto] apaisada:items-center apaisada:gap-x-4 apaisada:gap-y-1 apaisada:pt-2",
        )}
      >
        <div id="hl" className="max-[620px]:contents apaisada:contents">
          <h1 className="col-start-1 row-start-1 self-end font-sans leading-none">
            <button
              type="button"
              id="sn"
              title="Cambiar de canción"
              className="pointer-events-auto inline-flex min-h-8 max-w-full items-center gap-1 rounded-md bg-transparent p-0 text-left text-[15px] leading-tight font-semibold text-ink/85 hover:text-ink max-[620px]:min-h-6 max-[620px]:text-sm apaisada:min-h-6 apaisada:text-sm"
              onClick={() => acciones.cambiarCancion()}
            >
              <span className="truncate">{cancion}</span>
              <ChevronDown
                aria-hidden="true"
                className="size-4 flex-none text-soft"
              />
            </button>
          </h1>
          <span
            id="ac"
            className="col-start-1 row-start-2 min-w-0 truncate max-[620px]:leading-none apaisada:leading-none"
          >
            <span
              id="cn"
              className="mr-3 inline-block font-display text-[clamp(34px,5vw,48px)] leading-[1.1] max-[620px]:mr-2 max-[620px]:text-[30px] apaisada:mr-2 apaisada:text-[30px]"
            >
              {acorde}
            </span>
            <span
              id="cx"
              className="whitespace-nowrap text-ink/85 max-[620px]:text-sm apaisada:text-sm"
            >
              {despues && "después, " + despues}
            </span>
          </span>
          {conPosicion && (
            <span
              id="pos"
              className={cn(
                "ml-4 text-lg leading-tight font-semibold whitespace-nowrap max-[620px]:col-span-2 max-[620px]:row-start-5 max-[620px]:ml-0 max-[620px]:text-[15px] apaisada:hidden",
                // con la tablatura abajo no hay lugar: ya la muestra la tablatura
                flotante && "max-[620px]:hidden",
              )}
            >
              {posicion}
            </span>
          )}
          {leyenda && (
            <div
              className={cn(
                "max-[620px]:col-[1/-1] max-[620px]:row-start-4 apaisada:col-[1/-1] apaisada:row-start-3",
                hayConsigna && "max-[620px]:invisible apaisada:invisible",
              )}
            >
              <Leyenda />
            </div>
          )}
        </div>
        <div
          id="hr"
          className="flex flex-col items-end gap-2 max-[620px]:contents apaisada:contents"
        >
          <Modos valor={modo} onCambio={(mode) => cambiar({ mode })} />
          <ModoCompacto valor={modo} onCambio={(mode) => cambiar({ mode })} />
          <Compases />
          <Consigna className="max-[620px]:col-[1/-1] max-[620px]:row-start-4 max-[620px]:w-full apaisada:col-[1/-1] apaisada:row-start-3 apaisada:justify-self-end" />
        </div>
      </div>
    </>
  );
}

/** Los cinco modos, unidos sobre un riel oscuro; el elegido, en luna. */
function Modos(p: { valor: Modo; onCambio(m: Modo): void }) {
  return (
    <div
      id="mode"
      role="group"
      aria-label="Modo"
      className="pointer-events-auto flex gap-0.5 rounded-full bg-deep/80 p-1 max-[620px]:hidden apaisada:hidden"
    >
      {MODOS.map(([v, n]) => (
        <button
          key={v}
          type="button"
          aria-pressed={p.valor == v}
          className="min-h-10 rounded-full bg-transparent px-4 py-0 text-[15px] text-ink/85 transition-colors hover:bg-field/70 hover:text-ink aria-pressed:bg-moon aria-pressed:text-[#132628] pointer-coarse:min-h-11"
          onClick={() => p.onCambio(v)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

/**
 * En una pantalla compacta: el modo en un selector (el del sistema, que en el
 * celular abre su propia lista), en lugar de los cinco botones.
 */
function ModoCompacto(p: { valor: Modo; onCambio(m: Modo): void }) {
  return (
    <label className="pointer-events-auto relative col-start-2 row-span-2 row-start-1 hidden self-center max-[620px]:block apaisada:col-start-3 apaisada:block">
      <span className="sr-only">Modo</span>
      <select
        id="modo"
        value={p.valor}
        className="min-h-11 cursor-pointer appearance-none rounded-full bg-moon py-0 pr-9 pl-4 text-[15px] font-semibold text-[#132628] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
        onChange={(e) => p.onCambio(e.target.value as Modo)}
      >
        {MODOS.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#132628]"
      />
    </label>
  );
}

/** Los compases a la vista; la barrita de cada uno avanza con la banda. */
function Compases() {
  const compases = usePantalla((s) => s.compases);
  const actual = usePantalla((s) => s.actual);
  const siguientes = usePantalla((s) => s.siguientes);
  const progreso = usePantalla((s) => s.progreso);
  return (
    <div
      id="bars"
      role="group"
      aria-label="Compases: tocá un acorde para escucharlo"
      className="pointer-events-auto flex w-[min(330px,100%)] gap-1.5 max-[620px]:col-span-2 max-[620px]:row-start-3 max-[620px]:w-full apaisada:col-start-2 apaisada:row-span-2 apaisada:row-start-1 apaisada:justify-self-end"
    >
      {compases.map((n, b) => (
        <button
          key={b}
          type="button"
          className={cn(
            // en el celular, 44 px de alto para acertarle con el dedo
            "min-h-[30px] flex-1 rounded bg-transparent px-0 pt-[5px] pb-0.5 text-left text-sm leading-tight whitespace-nowrap max-[620px]:min-h-11 pointer-coarse:min-h-11 apaisada:min-h-11",
            b == actual && "text-moon",
          )}
          onClick={() => acciones.tocarCompas(b)}
        >
          <span className="mb-[5px] block h-1 rounded-full bg-ink/25">
            <span
              className="block h-full rounded-full bg-ink"
              style={{ width: `${avance(progreso, b) * 100}%` }}
            />
          </span>
          {n}
        </button>
      ))}
      {siguientes && (
        <button
          type="button"
          aria-label={siguientes}
          className="flex-[0_0_34px] rounded bg-transparent p-0 text-center text-[22px] max-[620px]:min-h-11 apaisada:min-h-11"
          onClick={() => acciones.verSiguientes()}
        >
          ›
        </button>
      )}
    </div>
  );
}

/** Cuánto del compás b ya sonó (0 a 1), con el progreso en semicorcheas. */
export const avance = (progreso: number, b: number) =>
  progreso < 0 ? 0 : Math.min(1, Math.max(0, (progreso - b * 16) / 16));
