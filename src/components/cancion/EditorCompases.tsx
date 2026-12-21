"use client";

/*
 * El editor de canción, compás por compás: cada compás con su forma, qué
 * dedos quedan apoyados al cambiar, qué acordes van bien y agregar o quitar
 * compases; y la mano derecha: el patrón, pintado casillero por casillero, y
 * su tablatura. La banda y el sonido son de la sesión (se le piden por
 * src/estado/puente); el compás elegido y lo que suena los publica ella
 * (src/estado/compas).
 */
import { useEffect, useRef, useState } from "react";

import {
  Desplegable,
  Nota,
  Plegable,
  Segmentado,
} from "@/components/ajustes/controles";
import { Acorde } from "@/components/app/Acorde";
import { Button } from "@/components/ui/button";

import {
  GOLPES,
  PATRONES,
  acorde,
  cuerdasDelGolpe,
  nombreAcorde,
  notacionDe,
  type Version,
} from "@/core";
import { useCompas } from "@/estado/compas";
import { acciones } from "@/estado/puente";
import { useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import {
  MAX_COMPASES,
  TIPOS,
  casillero,
  elegibles,
  formaDe,
  formasDe,
  patronDe,
  textoDelAcorde,
  textoDelCambio,
} from "./compases";
import { SOBRE_EL_TIPO } from "./ayudas";
import { CampoConAyuda, ConAyuda } from "./BotonAyuda";
import { FILA } from "./DatosCancion";

/** El compás elegido, dentro de la canción (que puede haber quedado más corta). */
function useElegido() {
  const n = useZapada((s) => s.song.c.length);
  const sel = useCompas((s) => s.sel);
  return Math.max(0, Math.min(sel, n - 1));
}

const TINTA = "#0a2126";
const APAGADO = "#b3cbca";

/** Diagrama de la forma del acorde. */
function Diagrama({
  v,
  zurdo,
  className,
}: {
  v: Version;
  zurdo: boolean;
  className?: string;
}) {
  const [, f, d] = v;
  const hi = Math.max(...f);
  const st = hi > 4 ? Math.min(...f.filter((x) => x > 0)) : 1;
  const X = (x: number) => 18 + (zurdo ? 5 - x : x) * 16;
  const Y = (k: number) => 24 + k * 20;
  return (
    <svg
      viewBox="0 0 116 108"
      aria-hidden="true"
      className={className}
      textAnchor="middle"
      fontSize={13}
      fontWeight={700}
      fill={TINTA}
    >
      {[0, 1, 2, 3, 4].map((k) => (
        <line
          key={"t" + k}
          x1="18"
          x2="98"
          y1={Y(k)}
          y2={Y(k)}
          stroke="#7f9ea0"
          strokeWidth={!k && st == 1 ? 5 : 1.5}
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((x) => (
        <g key={"c" + x}>
          <line
            x1={X(x)}
            x2={X(x)}
            y1="24"
            y2="104"
            stroke="#dfe7e6"
            strokeWidth="1.3"
          />
          {f[x] < 1 ? (
            <text fill={APAGADO} x={X(x)} y="16">
              {f[x] ? "x" : "o"}
            </text>
          ) : (
            <>
              <circle cx={X(x)} cy={Y(f[x] - st) + 10} r="8.5" fill="#f7dfc2" />
              <text x={X(x)} y={Y(f[x] - st) + 14.6}>
                {d[x]}
              </text>
            </>
          )}
        </g>
      ))}
      {st > 1 && (
        <text fill={APAGADO} x={zurdo ? 108 : 7} y={Y(0) + 15}>
          {st}
        </text>
      )}
    </svg>
  );
}

export function CompasPorCompas() {
  const song = useZapada((s) => s.song);
  const zurdo = useZapada((s) => s.left);
  const suena = useCompas((s) => s.suena);
  const sel = useElegido();
  const N = song.c.length;
  const nn = useZapada((s) => s.nn);
  const formas = formasDe(song, nn);
  const forma = (b: number) => formaDe(formas[b], song.v[b]);
  const big = N < 5;
  const o = forma(sel);
  const V = formas[sel];
  const { grupos } = elegibles(song, sel);
  const { notas, cifrado } = notacionDe(song.k, nn);
  const A = acorde(song.c[sel]);
  const otro = (r: number, q: string) =>
    acciones.cambiarAcordeCompas(r + ":" + q);
  return (
    <>
      <ConAyuda de="compases" className="mt-8 mb-3">
        <h2>Compás por compás</h2>
      </ConAyuda>
      <div id="cards" className="grid grid-cols-4 gap-2 max-[620px]:gap-1.25">
        {song.c.map((_, b) => {
          const v = forma(b);
          return (
            <button
              key={b}
              type="button"
              aria-pressed={b == sel}
              aria-label={`Compás ${b + 1}: ${v[0]}`}
              className={cn(
                "flex rounded-[14px] border-2 border-transparent bg-deep transition-colors hover:border-field aria-pressed:border-moon aria-pressed:bg-deep aria-pressed:text-ink",
                big
                  ? "flex-col items-center gap-0.5 px-1.5 pt-2.5 pb-2 max-[620px]:px-0.5"
                  : "min-h-12 items-baseline gap-2 px-3 py-2 max-[620px]:px-2",
                suena?.b == b && "bg-field aria-pressed:bg-field",
              )}
              onClick={() => acciones.elegirCompas(b)}
            >
              {big ? (
                <Diagrama
                  v={v}
                  zurdo={zurdo}
                  className="h-auto w-full max-w-[150px]"
                />
              ) : (
                <small className="text-[13px] text-soft">{b + 1}</small>
              )}
              <b
                className={cn(
                  "font-display leading-tight font-normal",
                  big
                    ? "text-[clamp(16px,3vw,25px)]"
                    : "text-[clamp(16px,2.4vw,21px)]",
                )}
              >
                {v[0]}
              </b>
            </button>
          );
        })}
      </div>
      <div className={FILA}>
        {!big && (
          <div id="sd" className="w-[118px] flex-none">
            <Diagrama v={o} zurdo={zurdo} className="block w-full" />
          </div>
        )}
        <Nota id="chg" className="flex-[1_1_240px]">
          {textoDelCambio(o, forma((sel + 1) % N))}
        </Nota>
      </div>
      <div
        id="pickh"
        className="mt-5 mb-2.5 flex flex-wrap items-center justify-between gap-x-4.5 gap-y-2"
      >
        <b id="ph" className="text-[17px] font-semibold">
          Compás {sel + 1}
        </b>
        {V.length > 1 && (
          <Segmentado
            id="vs"
            etiqueta="Forma del acorde"
            valor={song.v[sel] || 0}
            opciones={V.map(
              (v, i) =>
                [i, v[0] + (i ? ", más atmósfera" : ", simple")] as const,
            )}
            onCambio={(i) => acciones.elegirVersion(i)}
          />
        )}
      </div>
      <div id="cho" className="grid gap-3.5">
        {grupos.map((g, i) => (
          <div key={g.titulo} role="group" aria-labelledby={`cho${i}`}>
            <p
              id={`cho${i}`}
              className="mb-1.5 text-[15px] font-semibold text-soft"
            >
              {g.titulo}
            </p>
            <div className="grid grid-cols-7 gap-2 max-[620px]:grid-cols-4">
              {g.acordes.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={song.c[sel] == c}
                  onClick={() => acciones.cambiarAcordeCompas(c)}
                  className="rounded-[14px] bg-field px-1.5 py-2.5 font-display text-[21px] leading-tight font-normal transition-colors hover:bg-field/75 aria-pressed:bg-moon aria-pressed:text-[#132628]"
                >
                  <Acorde nombre={nombreAcorde(acorde(c), cifrado)} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Nota id="chd" className="mt-2.5">
        {textoDelAcorde(song, sel, nn)}
      </Nota>
      <div className={FILA}>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          disabled={N >= MAX_COMPASES}
          onClick={() => acciones.agregarCompas()}
        >
          Agregar un compás
        </Button>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          disabled={N < 2}
          onClick={() => acciones.quitarCompas()}
        >
          Quitar este
        </Button>
      </div>
      <Plegable titulo="Otro acorde">
        <div className="grid grid-cols-4 items-end gap-x-4 gap-y-3.5 pb-2.5 max-[820px]:grid-cols-2">
          <CampoConAyuda titulo="Fundamental" de="fundamental">
            {(id) => (
              <Desplegable
                id={id}
                className="bg-deep"
                value={A.r}
                onChange={(e) => otro(+e.target.value, A.q)}
              >
                {cifrado.map((x, i) => (
                  <option key={i} value={i}>
                    {`${x} (${notas[i]})`}
                  </option>
                ))}
              </Desplegable>
            )}
          </CampoConAyuda>
          <CampoConAyuda
            titulo="Tipo"
            de="tipo"
            ahora={[nombreAcorde(A, cifrado), SOBRE_EL_TIPO[A.q]]}
          >
            {(id) => (
              <Desplegable
                id={id}
                className="bg-deep"
                value={A.q}
                onChange={(e) => otro(A.r, e.target.value)}
              >
                {TIPOS.map(([q, n]) => (
                  <option key={q} value={q}>
                    {n}
                  </option>
                ))}
              </Desplegable>
            )}
          </CampoConAyuda>
        </div>
      </Plegable>
    </>
  );
}

/** Ancho de un elemento, al día (0 mientras no se ve). */
function useAncho<T extends Element>() {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, ancho] as const;
}

/** La tablatura de un compás con el patrón de la mano derecha. */
function TablaCompas({
  patron,
  forma,
  id,
  paso,
}: {
  patron: string;
  forma: Version;
  id: string;
  paso: number | null;
}) {
  const [ref, w] = useAncho<SVGSVGElement>();
  const X = (i: number) => 18 + (i * (w - 30)) / 16;
  const L = (x: number) => 16 + (5 - x) * 18;
  const c = acorde(id);
  return (
    <svg
      ref={ref}
      id="ct"
      role="img"
      aria-label="Tablatura del compás"
      viewBox={w ? `0 0 ${w} 148` : undefined}
      className="mt-3.5 block h-[148px] w-full"
      textAnchor="middle"
      fontSize={15}
      fontWeight={700}
      fill="#fff"
    >
      {w > 0 && (
        <>
          <rect
            fill="#ffffff2e"
            x={paso == null ? -40 : X(paso) - 12}
            y="4"
            width="24"
            height="122"
            rx="6"
          />
          {[0, 1, 2, 3, 4, 5].map((x) => (
            <line
              key={"l" + x}
              x1="0"
              x2={w}
              y1={L(x)}
              y2={L(x)}
              stroke="#55797f"
            />
          ))}
          {[...patron].map((k, i) => (
            <g key={i}>
              {cuerdasDelGolpe(k, i, forma[1], c).map(([x, f]) => (
                <g key={x}>
                  <rect
                    x={X(i) - 6}
                    y={L(x) - 8}
                    width={f > 9 ? 17 : 12}
                    height="16"
                    fill="var(--sea)"
                  />
                  <text x={X(i) + (f > 9 ? 2 : 0)} y={L(x) + 5.3}>
                    {k == "X" ? "x" : f}
                  </text>
                </g>
              ))}
              {i % 4 == 0 && (
                <text
                  x={X(i)}
                  y="138"
                  fontSize={13}
                  fontWeight={500}
                  fill="var(--soft)"
                >
                  {i / 4 + 1}
                </text>
              )}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

const ROTULO = "mt-3.5 mb-1.5";
const ROTULO_TEXTO = "text-sm font-semibold text-soft";

/** El color de cada casillero pintado: golpe, apagado o nota suelta. */
const PINTADO: Record<string, string> = {
  R: "bg-moon text-[#132628]",
  X: "bg-coral text-[#2b0f09]",
  N: "bg-aqua text-[#0a2126]",
};

export function ManoDerecha() {
  const song = useZapada((s) => s.song);
  const suena = useCompas((s) => s.suena);
  const sel = useElegido();
  const [pincel, setPincel] = useState("R");
  const p = patronDe(song);
  // con la banda tocando se ve el compás que suena; si no, el elegido
  const b = suena && suena.b < song.c.length ? suena.b : sel;
  const nn = useZapada((s) => s.nn);
  const forma = formaDe(formasDe(song, nn)[b], song.v[b]);
  const pintar = (i: number) => {
    const a = [...p];
    a[i] = a[i] == pincel ? "." : pincel;
    acciones.cambiarPatron(a.join(""), i);
  };
  return (
    <Plegable id="mdd" titulo="La mano derecha">
      <ConAyuda de="patrones" className={ROTULO}>
        <span className={ROTULO_TEXTO}>Patrones</span>
      </ConAyuda>
      <Segmentado
        id="pre"
        etiqueta="Patrones"
        valor={Object.keys(PATRONES).find((n) => PATRONES[n] == p) ?? ""}
        opciones={Object.keys(PATRONES).map((n) => [n, n] as const)}
        onCambio={(n) => acciones.cambiarPatron(PATRONES[n])}
      />
      <ConAyuda de="pintar" className={ROTULO}>
        <span className={ROTULO_TEXTO}>Golpe para pintar</span>
      </ConAyuda>
      <Segmentado
        id="br"
        etiqueta="Golpe para pintar"
        valor={pincel}
        opciones={GOLPES.map(
          ([k, n]) => [k, n + (/[1-4]/.test(k) ? " cuerda" : "")] as const,
        )}
        onCambio={(k) => setPincel(String(k))}
      />
      <div
        id="cells"
        className="mt-3.5 grid grid-cols-16 gap-1 max-[620px]:grid-cols-8"
      >
        {[...p].map((k, i) => {
          const c = casillero(k, i);
          return (
            <button
              key={i}
              type="button"
              className={cn(
                "flex min-h-15 flex-col items-center justify-center rounded-lg p-0 leading-[1.15] font-bold",
                PINTADO[c.clase] ?? (i % 4 ? "bg-deep" : "bg-[#203c3f]"),
                suena?.i == i && "outline-3 -outline-offset-1 outline-white",
              )}
              aria-label={`Casillero ${i + 1}: ${c.nombre}`}
              onClick={() => pintar(i)}
            >
              <span>{c.signo || " "}</span>
              <small
                className={cn(
                  "text-[13px] font-medium",
                  !c.clase && "text-soft",
                )}
              >
                {c.cuenta || " "}
              </small>
            </button>
          );
        })}
      </div>
      <TablaCompas
        patron={p}
        forma={forma}
        id={song.c[b]}
        paso={suena ? suena.i : null}
      />
    </Plegable>
  );
}
