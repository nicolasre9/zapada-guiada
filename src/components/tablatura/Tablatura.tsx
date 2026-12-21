"use client";

/*
 * La tablatura de la frase y, debajo, cuántas notas tiene y escucharla. En
 * Riffs, en su lugar, escuchar, deshacer y guardar el riff. El nivel se
 * cambia en la barra de abajo (AMano.tsx).
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { esTecnica, verTecnica } from "@/components/ayuda/abrir";
import { AccionesRiff } from "@/components/riff/EditorRiff";
import { Button } from "@/components/ui/button";
import { acciones } from "@/estado/puente";
import { ESCUCHAR_LENTA, useTablatura } from "@/estado/tablatura";
import { useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import { ALTO, anchoDe, dibujar } from "./dibujo";

export function Tablatura() {
  const t = useTablatura((s) => s);
  const riff = useZapada((s) => s.mode == "riff");
  // con la tablatura flotante, la frase se ve ahí: acá quedan los controles
  const flotante = useZapada((s) => s.flo) && !riff;
  if (!t.visible) return null;
  const oculto = !t.parado && "invisible";
  const sola = (
    <Button
      type="button"
      id="solo"
      variant="campo"
      size="pildora"
      className={cn(oculto)}
      onClick={() => acciones.escucharFrase(false)}
    >
      Escuchar sin banda
    </Button>
  );
  const lenta = (
    <Button
      type="button"
      id="slow"
      variant="campo"
      size="pildora"
      className={cn(oculto)}
      onClick={() => acciones.escucharFrase(true)}
    >
      {ESCUCHAR_LENTA}
    </Button>
  );
  return (
    <div id="tb" className="bg-sea pb-3.5">
      <div className="in">
        {!flotante && (
          <>
            <div className="flex items-center justify-between gap-2.5">
              <b id="th" className="text-[15px] font-semibold text-soft">
                {t.titulo}
              </b>
              <span id="tn" className="flex-1 font-bold text-moon">
                <TecnicaQueSuena texto={t.tecnica} clave={t.tecnicaClave} />
              </span>
              {!riff && sola}
            </div>
            <Pentagrama />
          </>
        )}
        <div
          id="dr"
          className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-2"
        >
          {!riff && (
            <span id="dd" className="flex-[1_1_150px] text-[15px] text-soft">
              {t.cantidad}
            </span>
          )}
          {riff ? (
            <AccionesRiff
              escuchar={
                <>
                  {sola}
                  {lenta}
                </>
              }
            />
          ) : (
            <>
              {flotante && sola}
              {lenta}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** La técnica de la nota que suena; tocarla abre su explicación en la Ayuda. */
export function TecnicaQueSuena(p: { texto: string; clave: string }) {
  const k = p.clave;
  if (!p.texto || !esTecnica(k)) return p.texto;
  return (
    <button
      type="button"
      title="Ver cómo se hace, en la Ayuda"
      className="cursor-pointer underline decoration-current/50 decoration-dotted underline-offset-4 hover:decoration-current"
      onClick={() => verTecnica(k)}
    >
      {p.texto}
    </button>
  );
}

const RAYA = "#55797f";

export function Pentagrama({ fondo = "var(--sea)" }: { fondo?: string }) {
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

  // la nota del riff que recibe el Tab
  const conTab = d.notas.find((n) => n.clase.includes("se"))?.k ?? 0;

  // Si la tablatura es más ancha que la pantalla, sigue a la nota que suena.
  const activa = d.notas[t.activa];
  useEffect(() => {
    const el = caja.current;
    if (!el || !activa || el.scrollWidth <= el.clientWidth + 4) return;
    el.scrollLeft = activa.x - el.clientWidth / 2;
  }, [activa]);

  return (
    <div id="ts" ref={caja} className="[scrollbar-width:thin] overflow-x-auto">
      <svg
        id="tab"
        className={cn("block h-[142px] w-full", t.atenuada && "opacity-50")}
        viewBox={`0 0 ${d.ancho} ${ALTO}`}
        style={{ width: d.ancho || undefined }}
        // en Riffs las notas se eligen (también con el teclado); si no, la
        // tablatura es un dibujo y lo que dice ya lo dice el mensaje
        aria-hidden={t.riff ? undefined : true}
        role={t.riff ? "group" : undefined}
        aria-label={
          t.riff
            ? "Notas del riff. Con las flechas se pasa de una a otra; Enter la elige y, elegida, arriba y abajo la hacen más aguda o más grave."
            : undefined
        }
        textAnchor="middle"
        fontSize={16}
        fontWeight={700}
        fill="#fff"
      >
        {d.cuerdas.map((y) => (
          <line key={"c" + y} stroke={RAYA} x1="0" x2={d.ancho} y1={y} y2={y} />
        ))}
        {d.barras.map((x) => (
          <line
            key={"b" + x}
            stroke={RAYA}
            x1={x}
            x2={x}
            y1={d.cuerdas[0]}
            y2={d.cuerdas[5]}
          />
        ))}
        {d.cuentas.map((c) => (
          <text
            key={"n" + c.x}
            x={c.x}
            y={c.y}
            fontSize={13}
            fontWeight={t.riff ? 600 : 500}
            fill="var(--soft)"
          >
            {c.texto}
          </text>
        ))}
        {d.notas.map((n) => {
          const on = n.k == t.activa;
          const elegida = n.clase.includes("se");
          const editable = n.id != null;
          return (
            <g
              key={n.k}
              className={cn(
                editable &&
                  "cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-moon [&:focus-visible>rect:first-child]:stroke-2",
                n.clase.includes("mu") && "opacity-45",
              )}
              onClick={
                editable
                  ? () => acciones.elegirNotaRiff(n.id as number)
                  : undefined
              }
              data-e={n.id}
              role={editable ? "button" : undefined}
              aria-label={n.nombre}
              aria-pressed={editable ? elegida : undefined}
              // una parada de Tab: la elegida o la primera
              tabIndex={editable ? (n.k == conTab ? 0 : -1) : undefined}
              onKeyDown={
                editable
                  ? (e) => {
                      const ir = (k: number) => {
                        e.preventDefault();
                        caja.current
                          ?.querySelector<SVGGElement>(
                            `[data-e="${d.notas[k]?.id}"]`,
                          )
                          ?.focus();
                      };
                      if (e.key == "ArrowRight") ir(n.k + 1);
                      else if (e.key == "ArrowLeft") ir(n.k - 1);
                      else if (e.key == "Home") ir(0);
                      else if (e.key == "End") ir(d.notas.length - 1);
                      else if (e.key == "Enter" || e.key == " ") {
                        e.preventDefault();
                        acciones.elegirNotaRiff(n.id as number);
                      } else if (
                        elegida &&
                        (e.key == "ArrowUp" || e.key == "ArrowDown")
                      ) {
                        e.preventDefault();
                        acciones.moverNotaRiff(e.key == "ArrowUp" ? 1 : -1);
                      }
                    }
                  : undefined
              }
            >
              {n.zona && (
                <rect
                  fill={elegida ? "#f7dfc23d" : "transparent"}
                  x={n.zona.x}
                  y="20"
                  width={n.zona.w}
                  height="106"
                />
              )}
              {n.cajas.map((c) => (
                <g key={c.y}>
                  <rect
                    fill={on ? "var(--moon)" : fondo}
                    x={c.x}
                    y={c.y}
                    width={c.w}
                    height="18"
                    rx={c.rx}
                  />
                  <text x={n.x} y={c.ty} fill={on ? "#132628" : undefined}>
                    {c.texto}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        {d.marcas.map((m, i) => (
          <path
            key={"m" + i}
            d={m.d}
            fill="none"
            stroke="var(--moon)"
            strokeWidth={m.punteada ? 1.5 : 2}
            strokeDasharray={m.punteada ? "4 4" : undefined}
          />
        ))}
        {d.rotulos.map((r, i) => (
          <text
            key={"r" + i}
            x={r.x}
            y={r.y}
            fontSize={13}
            fontWeight={600}
            fill="var(--moon)"
          >
            {r.texto}
          </text>
        ))}
      </svg>
    </div>
  );
}
