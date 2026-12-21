"use client";

/*
 * El mapa del modo Solo: quién toca, cuánto dura y la curva de energía con
 * sus cinco partes. Tocás una parte para elegirla y la podés practicar sola.
 */
import { Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Segmentado } from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import { SECCIONES_SOLO } from "@/core";
import { acciones } from "@/estado/puente";
import { useSolo } from "@/estado/solo";
import { cambiar, useZapada } from "@/estado/zapada";

import { ALTO, curva, punto } from "./curva";

const QUIEN = [
  ["yo", "Toco yo"],
  ["turno", "Nos turnamos"],
  ["ej", "Ejemplo"],
] as const;

/** Qué pasa con cada opción de quién toca, antes de empezar. */
export const SOBRE_QUIEN: Record<(typeof QUIEN)[number][0], string> = {
  yo: "Tocás vos todo el solo: la banda acompaña y el mapa te muestra las notas de cada parte.",
  turno:
    "Dos compases toca la página y dos vos: escuchás una idea y la contestás.",
  ej: "La página toca el solo entero, para escucharlo antes de probar.",
};

const DURACION = [
  [0, "20 compases"],
  [1, "32 compases"],
] as const;

export function MapaSolo() {
  const who = useZapada((s) => s.who);
  const len = useZapada((s) => s.len);
  const s = useSolo((x) => x);
  const lienzo = useRef<SVGSVGElement>(null);
  const [ancho, setAncho] = useState(0);

  useEffect(() => {
    const el = lienzo.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const c = useMemo(() => curva(len, ancho), [len, ancho]);
  const p =
    s.progreso < 0
      ? { cx: -20, cy: 0 }
      : punto(c, ancho, len, s.progreso, s.practicando ? s.elegida : null);

  return (
    <section className="in pt-1 pb-2.5" id="aw">
      <div className="flex flex-wrap justify-between gap-x-4.5 gap-y-2">
        <Segmentado
          id="who"
          etiqueta="Quién toca"
          valor={who}
          opciones={QUIEN}
          onCambio={(v) => cambiar({ who: v })}
        />
        <Segmentado
          id="len"
          etiqueta="Duración"
          valor={len ? 1 : 0}
          opciones={DURACION}
          onCambio={(v) => cambiar({ len: v })}
        />
      </div>
      <p className="mt-2 text-[15px] text-soft">{SOBRE_QUIEN[who]}</p>
      <svg
        id="arc"
        ref={lienzo}
        viewBox={`0 0 ${ancho} ${ALTO}`}
        role="group"
        aria-label="Mapa del solo: la energía sube hasta el clímax y baja en el cierre. Con las flechas se elige la parte."
        className="mt-3 block h-[158px] w-full"
        textAnchor="middle"
        fontSize={13}
      >
        {ancho > 0 && (
          <>
            {c.zonas.map((z, i) => {
              const elegida = i == s.seccion;
              return (
                <g
                  key={i}
                  data-parte={i}
                  role="button"
                  // una parada de Tab: la parte elegida; las flechas van a
                  // las otras
                  tabIndex={elegida ? 0 : -1}
                  aria-pressed={elegida}
                  aria-label={`${z.nombre}, parte ${i + 1} de ${c.zonas.length}`}
                  className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-moon [&:focus-visible>rect]:stroke-2"
                  onClick={() => acciones.elegirSeccion(i)}
                  onKeyDown={(e) => {
                    const ir = (j: number) => {
                      e.preventDefault();
                      if (j < 0 || j >= c.zonas.length) return;
                      acciones.elegirSeccion(j);
                      lienzo.current
                        ?.querySelector<SVGGElement>(`[data-parte="${j}"]`)
                        ?.focus();
                    };
                    if (e.key == "ArrowRight" || e.key == "ArrowDown")
                      ir(i + 1);
                    else if (e.key == "ArrowLeft" || e.key == "ArrowUp")
                      ir(i - 1);
                    else if (e.key == "Home") ir(0);
                    else if (e.key == "End") ir(c.zonas.length - 1);
                    else if (e.key == "Enter" || e.key == " ") ir(i);
                  }}
                >
                  <rect
                    fill={elegida ? "#ffffff14" : "transparent"}
                    x={z.x}
                    y="0"
                    width={z.w}
                    height="154"
                    rx="10"
                  />
                  <text
                    x={z.m}
                    y="143"
                    className="pointer-events-none"
                    fill={elegida ? "var(--moon)" : "var(--soft)"}
                    fontWeight={elegida ? 700 : 600}
                  >
                    {z.nombre}
                  </text>
                </g>
              );
            })}
            <path
              d={c.d}
              fill="#f7dfc22e"
              stroke="var(--moon)"
              strokeWidth={3}
              className="pointer-events-none"
            />
            <circle
              r="9"
              cx={p.cx}
              cy={p.cy}
              fill="var(--coral)"
              stroke="var(--sea)"
              strokeWidth={3}
            />
          </>
        )}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <Button
          type="button"
          id="lp"
          variant="campo"
          size="pildora"
          aria-pressed={s.practicando}
          onClick={() => acciones.practicarSeccion()}
        >
          {s.practicando ? (
            "Salir del bucle"
          ) : (
            <>
              <Play aria-hidden className="fill-current" />
              Practicar esta parte en bucle
            </>
          )}
        </Button>
        <p id="lpt" className="flex-[1_1_240px] text-[15px] text-soft">
          {s.practicando
            ? `Se repite ${SECCIONES_SOLO[s.elegida].n.toLowerCase()} hasta que salgas del bucle o pares. Al salir, vuelve el solo entero.`
            : ""}
        </p>
      </div>
    </section>
  );
}
