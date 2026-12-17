"use client";

/*
 * El mapa del modo Solo: quién toca, cuánto dura y la curva de energía con
 * sus cinco partes. Tocás una parte para elegirla y la podés practicar sola.
 * Usa los ids y clases de la app original (#aw, #arc, #lp).
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { Segmentado } from "@/components/ajustes/controles";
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
    <section className="in" id="aw">
      <div className="h">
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
      <svg
        id="arc"
        ref={lienzo}
        viewBox={`0 0 ${ancho} ${ALTO}`}
        role="img"
        aria-label="Mapa del solo: la energía sube hasta el clímax y baja en el cierre"
      >
        {ancho > 0 && (
          <>
            {c.zonas.map((z, i) => (
              <g
                key={i}
                className={i == s.seccion ? "se" : undefined}
                onClick={() => acciones.elegirSeccion(i)}
              >
                <rect
                  className="z"
                  x={z.x}
                  y="0"
                  width={z.w}
                  height="154"
                  rx="10"
                />
                <text x={z.m} y="143">
                  {z.nombre}
                </text>
              </g>
            ))}
            <path className="ar" d={c.d} />
            <circle className="po" r="9" cx={p.cx} cy={p.cy} />
          </>
        )}
      </svg>
      <div className="b">
        <button
          type="button"
          id="lp"
          aria-pressed={s.practicando}
          onClick={() => acciones.practicarSeccion()}
        >
          {s.practicando
            ? "Volver al solo entero"
            : "Practicar solo esta parte"}
        </button>
        <p id="lpt">
          {s.practicando
            ? `Se repite ${SECCIONES_SOLO[s.elegida].n.toLowerCase()} hasta que pares.`
            : ""}
        </p>
      </div>
    </section>
  );
}
