"use client";

/*
 * La tablatura de una toma, en renglones: el acorde arriba de cada compás,
 * tus notas en blanco sobre una caja clara y las de la página en agua, sin
 * caja (el fondo es el del panel). Mientras suena, una línea
 * sigue por dónde va y las notas que suenan se prenden.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { formasDeLaCancion, type Toma } from "@/core";
import { useToma } from "@/estado/toma";
import { cn } from "@/lib/utils";

import {
  ALTO_RENGLON,
  Y_CIFRADO,
  Y_NUMERO,
  dibujarToma,
  lugarDe,
  type Renglon,
} from "./dibujo";

const RAYA = "#55797f";
/** Ancho con que se dibuja antes de medir el contenedor. */
const ANCHO_INICIAL = 640;

export function TabToma({ toma }: { toma: Toma }) {
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // el nombre de cada acorde, con la forma que tocaba la banda
  const nombres = useMemo(
    () => formasDeLaCancion(toma.cancion).map((v) => v[0]),
    [toma.cancion],
  );
  const d = useMemo(
    () =>
      dibujarToma(
        toma,
        ancho || ANCHO_INICIAL,
        (k) => nombres[(toma.desde + k) % nombres.length],
      ),
    [toma, ancho, nombres],
  );

  const donde = useToma((s) => (s.suena == toma.id ? s.donde : null));
  const lugar = donde == null ? null : lugarDe(d, donde);

  // si lo que suena queda fuera de la vista, se acompaña con el scroll
  const renglonQueSuena = lugar?.renglon ?? null;
  useEffect(() => {
    if (renglonQueSuena == null) return;
    const el = caja.current?.children[renglonQueSuena] as
      HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [renglonQueSuena]);

  return (
    <div ref={caja} className="mt-3">
      {d.renglones.map((r, j) => (
        <RenglonToma
          key={r.desde}
          r={r}
          ancho={d.ancho}
          cuerdas={d.cuerdas}
          notas={toma.notas}
          donde={donde}
          linea={lugar?.renglon == j ? lugar.x : null}
        />
      ))}
    </div>
  );
}

function RenglonToma(p: {
  r: Renglon;
  ancho: number;
  cuerdas: number[];
  notas: Toma["notas"];
  donde: number | null;
  linea: number | null;
}) {
  const { r, ancho, cuerdas, notas, donde } = p;
  const arriba = cuerdas[0];
  const abajo = cuerdas[5];
  const fin = r.compases[r.compases.length - 1];
  return (
    <svg
      className="block w-full"
      viewBox={`0 0 ${ancho} ${ALTO_RENGLON}`}
      aria-hidden="true"
      textAnchor="middle"
      fontSize={16}
      fontWeight={700}
      fill="#fff"
    >
      {cuerdas.map((y) => (
        <line
          key={"c" + y}
          stroke={RAYA}
          x1={1}
          x2={fin.x + fin.w}
          y1={y}
          y2={y}
        />
      ))}
      {r.compases.map((c) => (
        <g key={"k" + c.k}>
          <line stroke={RAYA} x1={c.x} x2={c.x} y1={arriba} y2={abajo} />
          {c.cifrado && (
            <text
              x={c.x + 4}
              y={Y_CIFRADO}
              textAnchor="start"
              fontSize={15}
              fontWeight={600}
              fill="var(--ink)"
            >
              {c.cifrado}
            </text>
          )}
          <text
            x={c.x + 4}
            y={Y_NUMERO}
            textAnchor="start"
            fontSize={12}
            fontWeight={500}
            fill="var(--soft)"
          >
            {c.k + 1}
          </text>
        </g>
      ))}
      <line
        stroke={RAYA}
        x1={fin.x + fin.w}
        x2={fin.x + fin.w}
        y1={arriba}
        y2={abajo}
      />
      {p.linea != null && (
        <line
          stroke="var(--moon)"
          strokeWidth={2}
          opacity={0.7}
          x1={p.linea}
          x2={p.linea}
          y1={arriba - 12}
          y2={abajo + 12}
        />
      )}
      {r.notas.map((n) => {
        const e = notas[n.i];
        const on = donde != null && e.b <= donde && donde < e.b + e.d;
        return (
          <g key={n.i} className={cn(e.mu && "opacity-70")}>
            <rect
              fill={
                on
                  ? "var(--moon)"
                  : n.de == "yo"
                    ? "var(--field)"
                    : "var(--deep)"
              }
              x={n.caja.x}
              y={n.caja.y}
              width={n.caja.w}
              height="18"
              rx={n.caja.rx}
            />
            <text
              x={n.x}
              y={n.caja.ty}
              fill={
                on ? "#132628" : n.de == "pagina" ? "var(--aqua)" : undefined
              }
            >
              {n.caja.texto}
            </text>
          </g>
        );
      })}
      {r.marcas.map((m, i) => (
        <path
          key={"m" + i}
          d={m.d}
          fill="none"
          stroke="var(--moon)"
          strokeWidth={m.punteada ? 1.5 : 2}
          strokeDasharray={m.punteada ? "4 4" : undefined}
        />
      ))}
      {r.rotulos.map((x, i) => (
        <text
          key={"r" + i}
          x={x.x}
          y={x.y}
          fontSize={13}
          fontWeight={600}
          fill="var(--moon)"
        >
          {x.texto}
        </text>
      ))}
    </svg>
  );
}
