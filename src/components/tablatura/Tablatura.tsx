"use client";

/*
 * La tablatura de la frase y, debajo, la dificultad. Usa los ids y clases de
 * la app original (#tb, #tab, #dr...) para verse igual.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { esNivel } from "@/components/ajustes/textos";
import { dificultad } from "@/core";
import { acciones } from "@/estado/puente";
import { useTablatura } from "@/estado/tablatura";
import { cambiar, useZapada } from "@/estado/zapada";

import { ALTO, anchoDe, dibujar } from "./dibujo";

export function Tablatura() {
  const t = useTablatura((s) => s);
  if (!t.visible) return null;
  return (
    <div id="tb">
      <div className="in">
        <div className="h">
          <b id="th">{t.titulo}</b>
          <span id="tn">{t.tecnica}</span>
          <button
            type="button"
            id="solo"
            style={{ visibility: t.parado ? undefined : "hidden" }}
            onClick={() => acciones.escucharFrase(false)}
          >
            Escuchar sola
          </button>
        </div>
        <Pentagrama />
        <div id="dr">
          <Dificultad />
          <span id="dd">{t.cantidad}</span>
          <button
            type="button"
            id="slow"
            style={{ visibility: t.parado ? undefined : "hidden" }}
            onClick={() => acciones.escucharFrase(true)}
          >
            Escuchar lenta
          </button>
        </div>
      </div>
    </div>
  );
}

function Pentagrama() {
  const t = useTablatura((s) => s);
  const caja = useRef<HTMLDivElement>(null);
  const [contenedor, setContenedor] = useState(0);

  // El ancho disponible: la tablatura lo ocupa entero o se desplaza.
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setContenedor(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const d = useMemo(
    () =>
      dibujar(t.notas, anchoDe(t.notas, contenedor, t.oido), {
        riff: t.riff,
        oido: t.oido,
        seleccionada: t.parado ? t.seleccionada : null,
      }),
    [t.notas, contenedor, t.oido, t.riff, t.parado, t.seleccionada],
  );

  // Si la tablatura es más ancha que la pantalla, sigue a la nota que suena.
  const activa = d.notas[t.activa];
  useEffect(() => {
    const el = caja.current;
    if (!el || !activa || el.scrollWidth <= el.clientWidth + 4) return;
    el.scrollLeft = activa.x - el.clientWidth / 2;
  }, [activa]);

  const clases = [t.atenuada && "dim", t.riff && "ri"]
    .filter(Boolean)
    .join(" ");
  return (
    <div id="ts" ref={caja}>
      <svg
        id="tab"
        className={clases || undefined}
        viewBox={`0 0 ${d.ancho} ${ALTO}`}
        style={{ width: d.ancho || undefined }}
        aria-hidden="true"
      >
        {d.cuerdas.map((y) => (
          <line
            key={"c" + y}
            className="ln"
            x1="0"
            x2={d.ancho}
            y1={y}
            y2={y}
          />
        ))}
        {d.barras.map((x) => (
          <line
            key={"b" + x}
            className="ln"
            x1={x}
            x2={x}
            y1={d.cuerdas[0]}
            y2={d.cuerdas[5]}
          />
        ))}
        {d.cuentas.map((c) => (
          <text key={"n" + c.x} className="ct" x={c.x} y={c.y}>
            {c.texto}
          </text>
        ))}
        {d.notas.map((n) => (
          <g
            key={n.k}
            className={
              [n.clase, n.k == t.activa && "on"].filter(Boolean).join(" ") ||
              undefined
            }
            onClick={
              n.id != null
                ? () => acciones.elegirNotaRiff(n.id as number)
                : undefined
            }
            data-e={n.id}
          >
            {n.zona && (
              <rect
                className="hi"
                x={n.zona.x}
                y="20"
                width={n.zona.w}
                height="106"
              />
            )}
            {n.cajas.map((c) => (
              <g key={c.y}>
                <rect
                  className="bx"
                  x={c.x}
                  y={c.y}
                  width={c.w}
                  height="18"
                  rx={c.rx}
                />
                <text className="nu" x={n.x} y={c.ty}>
                  {c.texto}
                </text>
              </g>
            ))}
          </g>
        ))}
        {d.marcas.map((m, i) => (
          <path
            key={"m" + i}
            className="mk"
            d={m.d}
            strokeDasharray={m.punteada ? "4 4" : undefined}
            style={m.punteada ? { strokeWidth: 1.5 } : undefined}
          />
        ))}
        {d.rotulos.map((r, i) => (
          <text key={"r" + i} className="sm" x={r.x} y={r.y}>
            {r.texto}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Más fácil / más difícil, de a un nivel. */
function Dificultad() {
  const dif = useZapada((s) => s.dif);
  const df = useZapada((s) => s.df);
  const nivel = esNivel(dif, df);
  const ir = (d: number) => {
    const v = Math.min(10, Math.max(1, d));
    cambiar({ dif: v, df: dificultad(v) });
  };
  return (
    <>
      <button
        type="button"
        id="dm"
        aria-label="Más fácil"
        disabled={nivel && dif < 2}
        onClick={() => ir(dif - 1)}
      >
        −
      </button>
      <b id="dl" aria-live="polite">
        {nivel ? `Dificultad: ${dif} de 10` : "Dificultad: a medida"}
      </b>
      <button
        type="button"
        id="dp"
        aria-label="Más difícil"
        disabled={nivel && dif > 9}
        onClick={() => ir(dif + 1)}
      >
        +
      </button>
    </>
  );
}
