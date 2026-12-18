"use client";

/*
 * La tablatura de una toma, en renglones: el acorde arriba de cada compás,
 * tus notas en blanco sobre una caja clara y las de la página en agua, sin
 * caja (el fondo es el del panel). Mientras suena, una línea
 * sigue por dónde va y las notas que suenan se prenden.
 * Para editar: tocar una nota la elige; tocar donde no hay nada pone el
 * cursor, donde va la próxima nota que se toque en el mástil.
 * Corrida (el ajuste tv), va en un solo renglón, sin compases ni acordes,
 * que se desplaza de costado.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { formasDeLaCancion, type Toma } from "@/core";
import { elegirNota, ponerCursor, useToma, type Cursor } from "@/estado/toma";
import { useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import {
  ALTO_RENGLON,
  Y_CIFRADO,
  Y_NUMERO,
  dibujarToma,
  lineaDe,
  lugarDe,
  lugarDelCursor,
  puntoDe,
  type DibujoToma,
  type Renglon,
} from "./dibujo";

const RAYA = "#55797f";
/** Ancho con que se dibuja antes de medir el contenedor. */
const ANCHO_INICIAL = 640;

export function TabToma({ toma }: { toma: Toma }) {
  const corrida = useZapada((s) => s.tv == "corrida");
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
        corrida,
      ),
    [toma, ancho, nombres, corrida],
  );

  const donde = useToma((s) => (s.suena == toma.id ? s.donde : null));
  const lugar = donde == null ? null : lugarDe(d, donde);

  const elegida = useToma((s) => s.elegida);
  const cursor = useToma((s) => s.cursor);
  const enCursor = cursor ? lugarDelCursor(d, cursor.b) : null;
  const deLaElegida =
    elegida != null && toma.notas[elegida]
      ? lugarDe(d, toma.notas[elegida].b)
      : null;

  // lo que suena, la nota elegida o el cursor: si quedan fuera, se acompañan
  // (corrida, de costado: cuando se acerca al borde, la vista se corre)
  const seguir = (l: { renglon: number; x: number } | null) => {
    const el = caja.current;
    if (!l || !el) return;
    if (corrida) {
      const margen = Math.min(80, el.clientWidth / 4);
      if (
        l.x < el.scrollLeft + margen ||
        l.x > el.scrollLeft + el.clientWidth - margen
      )
        el.scrollTo({ left: l.x - el.clientWidth / 3, behavior: "smooth" });
      return;
    }
    const r = el.children[l.renglon] as HTMLElement | undefined;
    r?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  // mientras suena, de a renglón (o de a tramo, corrida)
  const tramo = lugar
    ? corrida
      ? Math.floor(lugar.x / 200)
      : lugar.renglon
    : null;
  useEffect(() => seguir(lugar), [tramo]); // eslint-disable-line react-hooks/exhaustive-deps
  const editado = deLaElegida ?? enCursor;
  useEffect(() => seguir(editado), [elegida, cursor]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={caja}
      className={cn(
        "mt-3",
        corrida && "[scrollbar-width:thin] overflow-x-auto pb-1",
      )}
    >
      {d.renglones.map((r, j) => (
        <RenglonToma
          key={r.desde}
          j={j}
          r={r}
          d={d}
          notas={toma.notas}
          donde={donde}
          linea={lugar?.renglon == j ? lugar.x : null}
          elegida={elegida}
          cursor={
            cursor && enCursor?.renglon == j
              ? { ...cursor, x: enCursor.x }
              : null
          }
        />
      ))}
    </div>
  );
}

function RenglonToma(p: {
  j: number;
  r: Renglon;
  d: DibujoToma;
  notas: Toma["notas"];
  donde: number | null;
  linea: number | null;
  elegida: number | null;
  cursor: (Cursor & { x: number }) | null;
}) {
  const { r, d, notas, donde } = p;
  const { ancho, cuerdas } = d;
  /** Tocar donde no hay nota: el cursor va ahí. */
  const alTocar = (e: React.MouseEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const k = ancho / caja.width;
    const punto = puntoDe(
      d,
      p.j,
      (e.clientX - caja.left) * k,
      (e.clientY - caja.top) * k,
    );
    if (punto) ponerCursor(punto);
  };
  const arriba = cuerdas[0];
  const abajo = cuerdas[5];
  const fin = r.compases[r.compases.length - 1];
  return (
    <svg
      className={cn("block cursor-crosshair", !d.corrida && "w-full")}
      style={d.corrida ? { width: ancho, height: ALTO_RENGLON } : undefined}
      viewBox={`0 0 ${ancho} ${ALTO_RENGLON}`}
      onClick={alTocar}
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
      {!d.corrida &&
        r.compases.map((c) => (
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
      {!d.corrida && (
        <line
          stroke={RAYA}
          x1={fin.x + fin.w}
          x2={fin.x + fin.w}
          y1={arriba}
          y2={abajo}
        />
      )}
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
      {p.cursor && (
        <g stroke="var(--moon)" fill="none" strokeWidth={2}>
          <line
            x1={p.cursor.x}
            x2={p.cursor.x}
            y1={arriba - 12}
            y2={abajo + 8}
            strokeDasharray="4 3"
          />
          <rect
            x={p.cursor.x - 9}
            y={lineaDe(p.cursor.s) - 9}
            width={18}
            height={18}
            rx={5}
          />
        </g>
      )}
      {r.notas.map((n) => {
        const e = notas[n.i];
        const on = donde != null && e.b <= donde && donde < e.b + e.d;
        const elegida = n.i == p.elegida;
        return (
          <g
            key={n.i}
            className={cn("cursor-pointer", e.mu && "opacity-70")}
            onClick={(ev) => {
              ev.stopPropagation();
              elegirNota(n.i);
            }}
          >
            {/* más grande que la caja, para tocarla con el dedo */}
            <rect
              fill="transparent"
              x={n.caja.x - 4}
              y={n.caja.y - 3}
              width={n.caja.w + 8}
              height={24}
            />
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
              stroke={elegida ? "var(--moon)" : undefined}
              strokeWidth={elegida ? 2.5 : undefined}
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
