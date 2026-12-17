"use client";

/*
 * El editor de canción, compás por compás: cada compás con su forma, qué
 * dedos quedan apoyados al cambiar, qué acordes van bien y agregar o quitar
 * compases; y la mano derecha: el patrón, pintado casillero por casillero, y
 * su tablatura. La banda y el sonido son de la sesión (se le piden por
 * src/estado/puente); el compás elegido y lo que suena los publica ella
 * (src/estado/compas). Usa los ids de la app original para verse igual.
 */
import { useEffect, useRef, useState } from "react";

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

/** El compás elegido, dentro de la canción (que puede haber quedado más corta). */
function useElegido() {
  const n = useZapada((s) => s.song.c.length);
  const sel = useCompas((s) => s.sel);
  return Math.max(0, Math.min(sel, n - 1));
}

/** Diagrama de la forma del acorde (como el de la app original). */
function Diagrama({ v, zurdo }: { v: Version; zurdo: boolean }) {
  const [, f, d] = v;
  const hi = Math.max(...f);
  const st = hi > 4 ? Math.min(...f.filter((x) => x > 0)) : 1;
  const X = (x: number) => 18 + (zurdo ? 5 - x : x) * 16;
  const Y = (k: number) => 24 + k * 20;
  return (
    <svg viewBox="0 0 116 108" aria-hidden="true">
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
            <text className="o" x={X(x)} y="16">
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
        <text className="o" x={zurdo ? 108 : 7} y={Y(0) + 15}>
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
  const formas = formasDe(song);
  const forma = (b: number) => formaDe(formas[b], song.v[b]);
  const big = N < 5;
  const o = forma(sel);
  const V = formas[sel];
  const { lista, bien } = elegibles(song, sel);
  const { notas, cifrado } = notacionDe(song.k);
  const A = acorde(song.c[sel]);
  const otro = (r: number, q: string) =>
    acciones.cambiarAcordeCompas(r + ":" + q);
  return (
    <div className={big ? undefined : "lar"} style={{ display: "contents" }}>
      <h2>Compás por compás</h2>
      <div id="cards">
        {song.c.map((_, b) => {
          const v = forma(b);
          return (
            <button
              key={b}
              aria-pressed={b == sel}
              aria-label={`Compás ${b + 1}: ${v[0]}`}
              className={suena?.b == b ? "now" : undefined}
              onClick={() => acciones.elegirCompas(b)}
            >
              {big ? <Diagrama v={v} zurdo={zurdo} /> : <small>{b + 1}</small>}
              <b>{v[0]}</b>
            </button>
          );
        })}
      </div>
      <div className="ln2">
        <div id="sd">{!big && <Diagrama v={o} zurdo={zurdo} />}</div>
        <p className="n" id="chg" style={{ margin: 0 }}>
          {textoDelCambio(o, forma((sel + 1) % N))}
        </p>
      </div>
      <div id="pickh">
        <b id="ph">Compás {sel + 1}</b>
        <div className="seg" id="vs">
          {V.length > 1 &&
            V.map((v, i) => (
              <button
                key={i}
                aria-pressed={(song.v[sel] || 0) == i}
                onClick={() => acciones.elegirVersion(i)}
              >
                {v[0]}
                {i ? ", más atmósfera" : ", simple"}
              </button>
            ))}
        </div>
      </div>
      <div id="cho">
        {lista.map((c) => (
          <button
            key={c}
            aria-pressed={song.c[sel] == c}
            onClick={() => acciones.cambiarAcordeCompas(c)}
          >
            <b>{nombreAcorde(acorde(c), cifrado)}</b>
            {bien.includes(c) ? <em>Va bien</em> : <span>&nbsp;</span>}
          </button>
        ))}
      </div>
      <p className="n" id="chd">
        {textoDelAcorde(song, sel)}
      </p>
      <div className="ln2">
        <button
          disabled={N >= MAX_COMPASES}
          onClick={() => acciones.agregarCompas()}
        >
          Agregar un compás
        </button>
        <button disabled={N < 2} onClick={() => acciones.quitarCompas()}>
          Quitar este
        </button>
      </div>
      <details>
        <summary>Otro acorde</summary>
        <div className="g2" style={{ paddingBottom: 10 }}>
          <label>
            <span>Fundamental</span>
            <select value={A.r} onChange={(e) => otro(+e.target.value, A.q)}>
              {cifrado.map((x, i) => (
                <option key={i} value={i}>
                  {`${x} (${notas[i]})`}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Tipo</span>
            <select value={A.q} onChange={(e) => otro(A.r, e.target.value)}>
              {TIPOS.map(([q, n]) => (
                <option key={q} value={q}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
    </div>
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
    >
      {w > 0 && (
        <>
          <rect
            className="hl"
            x={paso == null ? -40 : X(paso) - 12}
            y="4"
            width="24"
            height="122"
            rx="6"
          />
          {[0, 1, 2, 3, 4, 5].map((x) => (
            <line key={"l" + x} x1="0" x2={w} y1={L(x)} y2={L(x)} />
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
                  />
                  <text x={X(i) + (f > 9 ? 2 : 0)} y={L(x) + 5.3}>
                    {k == "X" ? "x" : f}
                  </text>
                </g>
              ))}
              {i % 4 == 0 && (
                <text className="ct" x={X(i)} y="138">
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

export function ManoDerecha() {
  const song = useZapada((s) => s.song);
  const suena = useCompas((s) => s.suena);
  const sel = useElegido();
  const [pincel, setPincel] = useState("R");
  const p = patronDe(song);
  // con la banda tocando se ve el compás que suena; si no, el elegido
  const b = suena && suena.b < song.c.length ? suena.b : sel;
  const forma = formaDe(formasDe(song)[b], song.v[b]);
  const pintar = (i: number) => {
    const a = [...p];
    a[i] = a[i] == pincel ? "." : pincel;
    acciones.cambiarPatron(a.join(""), i);
  };
  return (
    <details id="mdd">
      <summary>La mano derecha</summary>
      <span className="lab">Patrones</span>
      <div className="seg" id="pre">
        {Object.entries(PATRONES).map(([n, v]) => (
          <button
            key={n}
            aria-pressed={v == p}
            onClick={() => acciones.cambiarPatron(v)}
          >
            {n}
          </button>
        ))}
      </div>
      <span className="lab">Golpe para pintar</span>
      <div className="seg" id="br">
        {GOLPES.map(([k, n]) => (
          <button
            key={k}
            aria-pressed={k == pincel}
            onClick={() => setPincel(k)}
          >
            {n}
            {/[1-4]/.test(k) ? " cuerda" : ""}
          </button>
        ))}
      </div>
      <div id="cells">
        {[...p].map((k, i) => {
          const c = casillero(k, i);
          const ahora = suena?.i == i ? "now" : "";
          return (
            <button
              key={i}
              className={
                [c.clase, ahora].filter(Boolean).join(" ") || undefined
              }
              aria-label={`Casillero ${i + 1}: ${c.nombre}`}
              onClick={() => pintar(i)}
            >
              <span>{c.signo || " "}</span>
              <small>{c.cuenta || " "}</small>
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
    </details>
  );
}
