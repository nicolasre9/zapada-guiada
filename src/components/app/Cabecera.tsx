"use client";

/*
 * Arriba de todo, sobre el cielo del mástil: la canción, el acorde que suena
 * y el que sigue, los modos y los cuatro compases a la vista.
 */
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { amanecerDe } from "@/components/mastil/mar";
import { cn } from "@/lib/utils";
import { usePantalla } from "@/estado/pantalla";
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

export function Cabecera() {
  const cancion = usePantalla((s) => s.cancion);
  const acorde = usePantalla((s) => s.acorde);
  const despues = usePantalla((s) => s.despues);
  const posicion = usePantalla((s) => s.posicion);
  const modo = useZapada((s) => s.mode);
  const velo = VELO * amanecerDe(useZapada((s) => s.luces.length));
  // en Canción y Riffs el mástil es una franja: no hay lugar para la posición
  const conPosicion = modo != "base" && modo != "riff";
  // va al lado del acorde: a la derecha caería sobre los números de los trastes
  const flotante = useZapada((s) => s.flo);
  const leyenda = useZapada((s) => s.ley) && conPosicion;
  // en el celular, con la banda sonando, la consigna ocupa ese lugar
  const hayConsigna = usePantalla((s) => !!s.consigna);
  // en el celular no hay lugar para todo: el acorde que suena ya se ve en los
  // compases, y queda la leyenda
  const sinLugar = conPosicion && flotante && "max-[620px]:hidden";
  // el velo va aparte, debajo de las notas del mástil, y la cabecera encima
  // de ellas; cubre la franja del texto, sin la consigna
  const caja = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState(0);
  useLayoutEffect(() => {
    const el = caja.current!;
    const medir = () => {
      const arriba = el.getBoundingClientRect().top;
      let abajo = 0;
      for (const q of ["#hl", "#bars", "#mode"]) {
        const h = el.querySelector(q);
        if (h) abajo = Math.max(abajo, h.getBoundingClientRect().bottom);
      }
      setAlto(Math.round(abajo - arriba));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    for (const h of el.children) ro.observe(h);
    return () => ro.disconnect();
  }, []);
  const laPosicion = (
    <span
      id="pos"
      className={cn(
        "ml-4 text-lg leading-tight font-semibold whitespace-nowrap max-[620px]:ml-0 max-[620px]:basis-full max-[620px]:text-[15px]",
        sinLugar,
      )}
    >
      {posicion}
    </span>
  );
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
        className="pointer-events-none relative z-30 in flex justify-between gap-4 pt-3.5 max-[620px]:flex-col max-[620px]:gap-1 max-[620px]:pt-2.5"
      >
        <div
          id="hl"
          className={cn(
            "max-[620px]:flex max-[620px]:flex-wrap max-[620px]:items-baseline",
            sinLugar && !leyenda && "max-[620px]:hidden",
          )}
        >
          <h1
            className={cn(
              "font-sans leading-none max-[620px]:basis-full",
              sinLugar,
            )}
          >
            <button
              type="button"
              id="sn"
              title="Cambiar de canción"
              className="pointer-events-auto inline-flex min-h-8 items-center gap-1 rounded-md bg-transparent p-0 text-left text-[15px] leading-tight font-semibold text-ink/85 hover:text-ink max-[620px]:min-h-7 max-[620px]:text-sm"
              onClick={() => acciones.cambiarCancion()}
            >
              {cancion}
              <ChevronDown aria-hidden="true" className="size-4 text-soft" />
            </button>
          </h1>
          <span
            id="cn"
            className={cn(
              "mr-3 inline-block font-display text-[clamp(34px,5vw,48px)] leading-[1.1] max-[620px]:text-[32px]",
              sinLugar,
            )}
          >
            {acorde}
          </span>
          <span
            id="cx"
            className={cn("whitespace-nowrap text-ink/85", sinLugar)}
          >
            {despues && "después, " + despues}
          </span>
          {conPosicion && laPosicion}
          {leyenda && (
            <div className={cn(hayConsigna && "max-[620px]:hidden")}>
              <Leyenda />
            </div>
          )}
        </div>
        <div
          id="hr"
          className="flex flex-col items-end gap-2 max-[620px]:order-[-1] max-[620px]:items-stretch"
        >
          <Modos valor={modo} onCambio={(mode) => cambiar({ mode })} />
          <Compases />
          <Consigna />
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
      className="pointer-events-auto flex gap-0.5 rounded-full bg-deep/80 p-1"
    >
      {MODOS.map(([v, n]) => (
        <button
          key={v}
          type="button"
          aria-pressed={p.valor == v}
          className="min-h-10 rounded-full bg-transparent px-4 py-0 text-[15px] text-ink/85 transition-colors hover:bg-field/70 hover:text-ink aria-pressed:bg-moon aria-pressed:text-[#132628] max-[620px]:min-h-9 max-[620px]:flex-1 max-[620px]:px-1 max-[620px]:text-sm"
          onClick={() => p.onCambio(v)}
        >
          {n}
        </button>
      ))}
    </div>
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
      className="pointer-events-auto flex w-[min(330px,100%)] gap-1.5"
    >
      {compases.map((n, b) => (
        <button
          key={b}
          type="button"
          className={cn(
            "min-h-[30px] flex-1 rounded bg-transparent px-0 pt-[5px] pb-0.5 text-left text-sm leading-tight whitespace-nowrap",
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
          className="flex-[0_0_34px] rounded bg-transparent p-0 text-center text-[22px]"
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
