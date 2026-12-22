"use client";

/*
 * Arriba de todo, sobre el cielo del mástil: la canción (tocando el nombre
 * se elige otra; al lado, Editar canción), el acorde que suena y el que
 * sigue, los modos y los cuatro compases a la vista.
 *
 * En una pantalla compacta (celular parado o acostado) la cabecera es una
 * grilla: la canción y el acorde a la izquierda, el modo en un selector
 * compacto a la derecha, y abajo los compases y la leyenda (o la tarjeta).
 * Para eso los dos bloques de la pantalla grande (#hl y #hr) se disuelven
 * (`contents`) y sus partes se ubican en la grilla.
 *
 * Las tarjetas (la bienvenida, la línea del modo, la consigna) tienen su lugar
 * reservado, donde no hay notas: ver tarjeta.ts.
 */
import { ArrowLeft, ChevronDown, Pencil } from "lucide-react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { enNivel } from "@/components/ajustes/textos";
import { amanecerDe } from "@/components/mastil/mar";
import { useMedia } from "@/lib/pantalla";
import { cn } from "@/lib/utils";
import { tiendaPantalla, usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import {
  cambiar,
  cerrarEditor,
  editarCancion,
  MODOS_DE_PRACTICA,
  NOMBRE_DEL_MODO,
  useZapada,
  type Modo,
} from "@/estado/zapada";

import { Acorde } from "./Acorde";
import { Bienvenida, useTarjeta } from "./Bienvenida";
import { Leyenda } from "./Leyenda";
import { conFila } from "./Muelle";
import {
  AnuncioDeConsigna,
  Consigna,
  Cuenta,
  useConsigna,
} from "./SobreElMastil";
import { ALTO_EN_EL_CIELO, CIELO_ANCHO } from "./tarjeta";

/** Opacidad del velo con el amanecer pleno. */
const VELO = 0.55;

/** Las formas de practicar. El editor de la canción no es una: se abre aparte. */
const MODOS = MODOS_DE_PRACTICA.map((m) => [m, NOMBRE_DEL_MODO[m]] as const);

/** Lo que tapa el velo, y de lo que el mástil queda debajo. */
const CON_VELO = "#hl > *, #cielo, #mode, #modo, #bars";

export function Cabecera() {
  const cancion = usePantalla((s) => s.cancion);
  const acorde = usePantalla((s) => s.acorde);
  const despues = usePantalla((s) => s.despues);
  const contando = usePantalla((s) => s.preparando || s.cuenta != null);
  const posicion = usePantalla((s) => s.posicion);
  const modo = useZapada((s) => s.mode);
  const velo = VELO * amanecerDe(useZapada((s) => s.luces.length));
  // en Canción y Riffs el mástil es una franja: no hay lugar para la posición
  const conPosicion = modo != "base" && modo != "riff";
  const flotante = useZapada((s) => s.flo);
  const leyenda = useZapada((s) => s.ley) && conPosicion;
  // las tarjetas: en el cielo si entran; si no, en el renglón de la leyenda
  const enElCielo = useMedia(CIELO_ANCHO);
  const hayConsigna = useConsigna() != null;
  const hayTarjeta = useTarjeta() != null || hayConsigna;
  const conConsignas = useZapada((s) => s.cns) || modo != "libre";
  const renglon =
    conPosicion && (leyenda || (!enElCielo && (conConsignas || hayTarjeta)));
  const conSelector = usePantalla((s) => s.panel == "pc1");
  // en concentración quedan los acordes y la consigna
  const foco = usePantalla((s) => s.foco);
  // el velo va aparte, debajo de las notas del mástil, y la cabecera encima
  // de ellas; cubre la franja del texto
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
  }, [enElCielo, renglon, foco]);
  const tarjetas = (fina: boolean) => (
    <>
      <Consigna fina={fina} />
      <Bienvenida fina={fina} />
    </>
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
        className={cn(
          "pointer-events-none relative z-30 in flex justify-between gap-4 pt-3.5",
          // celular parado: canción y acorde | modo; abajo, compases y leyenda
          "max-[620px]:grid max-[620px]:grid-cols-[minmax(0,1fr)_auto] max-[620px]:gap-x-3 max-[620px]:gap-y-1 max-[620px]:pt-2",
          // acostado: canción y acorde | compases | modo; abajo, la leyenda
          "apaisada:grid apaisada:grid-cols-[auto_minmax(0,1fr)_auto] apaisada:items-center apaisada:gap-x-4 apaisada:gap-y-1 apaisada:pt-2",
        )}
      >
        <div
          id="hl"
          className={cn(
            "flex-1 max-[620px]:contents apaisada:contents",
            // al lado de una tarjeta, un ancho propio: que lo que cambia al
            // tocar no la mueva
            enElCielo && "max-w-[430px]",
          )}
        >
          <div
            className={cn(
              "col-start-1 row-start-1 flex min-w-0 items-center gap-2.5 self-end",
              foco && "hidden",
            )}
          >
            <h1 className="min-w-0 font-sans leading-none">
              <button
                type="button"
                id="sn"
                title="Cambiar de canción"
                aria-haspopup="dialog"
                aria-expanded={conSelector}
                aria-controls="pc1"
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
            <EditarCancion modo={modo} />
          </div>
          <span
            id="ac"
            className="col-start-1 row-start-2 inline-block max-w-full min-w-0 truncate align-bottom max-[620px]:leading-none apaisada:leading-none"
          >
            <span
              id="cn"
              className="mr-3 inline-block font-display text-[clamp(34px,5vw,48px)] leading-[1.1] max-[620px]:mr-2 max-[620px]:text-[30px] apaisada:mr-2 apaisada:text-[30px]"
            >
              <Acorde nombre={acorde} className="text-[0.66em]" />
            </span>
            <span
              id="cx"
              className="whitespace-nowrap text-ink/85 max-[620px]:text-sm apaisada:text-sm"
            >
              {/* antes del primer compás, la cuenta va en este lugar */}
              <Cuenta />
              {despues && !contando && (
                <>
                  después, <Acorde nombre={despues} />
                </>
              )}
            </span>
          </span>
          {conPosicion && !foco && (
            <span
              id="pos"
              className={cn(
                "ml-4 text-lg leading-tight font-semibold whitespace-nowrap max-[620px]:col-span-2 max-[620px]:row-start-5 max-[620px]:ml-0 max-[620px]:text-[15px] apaisada:hidden",
                // con la tablatura abajo no hay lugar: ya la muestra la tablatura
                flotante && (enElCielo ? "hidden" : "max-[620px]:hidden"),
              )}
            >
              {posicion}
            </span>
          )}
          {renglon && (
            <div
              id="renglon"
              className={cn(
                "mt-2 grid items-center max-[620px]:col-[1/-1] max-[620px]:row-start-4 max-[620px]:mt-0.5 apaisada:col-[1/-1] apaisada:row-start-3 apaisada:mt-0",
                !enElCielo && "min-h-11 *:[grid-area:1/1]",
              )}
            >
              {leyenda && !foco && (
                <div className={cn(!enElCielo && hayTarjeta && "invisible")}>
                  <Leyenda />
                </div>
              )}
              {!enElCielo && tarjetas(true)}
            </div>
          )}
        </div>
        {enElCielo && (
          <div
            id="cielo"
            className={cn(
              "max-w-[360px] flex-1",
              conPosicion && ALTO_EN_EL_CIELO,
            )}
          >
            {conPosicion && tarjetas(false)}
          </div>
        )}
        <AnuncioDeConsigna />
        <div
          id="hr"
          className="flex w-[330px] max-w-[48%] flex-none flex-col items-end gap-2 max-[620px]:contents apaisada:contents"
        >
          {!foco && (
            <>
              <Modos valor={modo} onCambio={(mode) => cambiar({ mode })} />
              <ModoCompacto
                valor={modo}
                onCambio={(mode) => cambiar({ mode })}
              />
            </>
          )}
          <Compases />
        </div>
      </div>
    </>
  );
}

/**
 * Al lado del nombre: Editar canción, o, con el editor abierto, volver al
 * modo en el que se estaba. En el celular, solo el ícono.
 */
function EditarCancion({ modo }: { modo: Modo }) {
  const ant = useZapada((s) => s.ant);
  const editando = modo == "base";
  const texto = editando
    ? `Volver a ${NOMBRE_DEL_MODO[ant]}`
    : "Editar canción";
  return (
    <button
      type="button"
      id="edc"
      title={texto}
      className={cn(
        // el área para el dedo es más grande que el botón (::after)
        "pointer-events-auto relative inline-flex min-h-7 flex-none items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold whitespace-nowrap ring-[1.5px] ring-ink/40 transition-colors ring-inset after:absolute after:-inset-2 hover:bg-field hover:ring-ink/70 max-[620px]:size-7 max-[620px]:justify-center max-[620px]:px-0 apaisada:size-7 apaisada:justify-center apaisada:px-0",
        editando
          ? "bg-moon text-[#132628] ring-moon hover:bg-moon/90 hover:ring-moon"
          : "bg-transparent text-ink/85",
      )}
      onClick={() => (editando ? cerrarEditor() : editarCancion())}
    >
      {editando ? (
        <ArrowLeft aria-hidden className="size-4" />
      ) : (
        <Pencil aria-hidden className="size-3.5" />
      )}
      <span className="max-[620px]:sr-only apaisada:sr-only">{texto}</span>
    </button>
  );
}

/** Los cuatro modos, unidos sobre un riel oscuro; el elegido, en luna. */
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
 * celular abre su propia lista), en lugar de los cuatro botones. Con el
 * editor de la canción abierto lo dice, y elegir un modo lo cierra.
 */
function ModoCompacto(p: { valor: Modo; onCambio(m: Modo): void }) {
  return (
    <div className="col-start-2 row-span-2 row-start-1 hidden flex-col items-center gap-0.5 self-center max-[620px]:flex apaisada:col-start-3 apaisada:flex">
      <SelectorDeModo {...p} />
      {conFila(p.valor) && <NivelCompacto />}
    </div>
  );
}

/** En qué nivel estás: en el celular, el nivel se cambia dentro de Más. */
function NivelCompacto() {
  const dif = useZapada((s) => s.dif);
  const justo = useZapada(enNivel);
  return (
    <span id="nivel-compacto" className="text-sm leading-none text-ink/85">
      {justo ? `Nivel ${dif}` : "Nivel a medida"}
    </span>
  );
}

function SelectorDeModo(p: { valor: Modo; onCambio(m: Modo): void }) {
  return (
    <label className="pointer-events-auto relative block">
      <span className="sr-only">Modo</span>
      <select
        id="modo"
        value={p.valor}
        className="min-h-11 cursor-pointer appearance-none rounded-full bg-moon py-0 pr-9 pl-4 text-[15px] font-semibold text-[#132628] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
        onChange={(e) => p.onCambio(e.target.value as Modo)}
      >
        {p.valor == "base" && (
          <option value="base" disabled hidden>
            Canción
          </option>
        )}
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
  const numeros = usePantalla((s) => s.numeros);
  const total = usePantalla((s) => s.total);
  const tramo = tramoDe(numeros, total, progreso < 0 ? null : actual);
  return (
    <div
      id="bars"
      className="pointer-events-auto w-[min(330px,100%)] max-[620px]:col-span-2 max-[620px]:row-start-3 max-[620px]:w-full apaisada:col-start-2 apaisada:row-span-2 apaisada:row-start-1 apaisada:justify-self-end"
    >
      <div
        role="group"
        aria-label="Compases: tocá un acorde para escucharlo"
        className="flex gap-1.5"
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
            <Acorde nombre={n} />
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
      {tramo && (
        <p className="mt-1 max-w-none text-sm leading-none text-ink/75 tabular-nums max-[620px]:-mt-1 apaisada:-mt-1">
          {tramo}
        </p>
      )}
    </div>
  );
}

/**
 * Qué parte de la canción se ve, si no entra entera: "Compases 1–4 de 12" o,
 * mientras suena, "Compás 5 de 12". Si la ventana da la vuelta, "5–6 y 1–2".
 */
export function tramoDe(
  numeros: readonly number[],
  total: number,
  suena: number | null,
): string {
  if (!numeros.length || total <= numeros.length) return "";
  if (suena != null) return `Compás ${numeros[suena]} de ${total}`;
  const corte = numeros.indexOf(1);
  const partes =
    corte > 0 ? [numeros.slice(0, corte), numeros.slice(corte)] : [numeros];
  const texto = partes
    .map((l) => (l.length > 1 ? `${l[0]}–${l.at(-1)}` : l[0]))
    .join(" y ");
  return `Compases ${texto} de ${total}`;
}

/** Cuánto del compás b ya sonó (0 a 1), con el progreso en semicorcheas. */
export const avance = (progreso: number, b: number) =>
  progreso < 0 ? 0 : Math.min(1, Math.max(0, (progreso - b * 16) / 16));
