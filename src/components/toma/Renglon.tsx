/*
 * Las piezas de un renglón de la tablatura de una toma, en SVG: la pauta (las
 * cuerdas, los compases y los acordes) y las notas con sus técnicas. Las usan
 * la toma abierta (TabToma) y la tablatura flotante.
 */
import type { NotaToma } from "@/core";
import { cn } from "@/lib/utils";

import { Y_CIFRADO, Y_NUMERO, type DibujoToma, type Renglon } from "./dibujo";

export const RAYA = "#55797f";

export function Pauta({
  r,
  d,
  sinCuerdas,
  primero = 1,
}: {
  r: Renglon;
  d: DibujoToma;
  /** Las cuerdas las dibuja quien la usa (la flotante, de lado a lado). */
  sinCuerdas?: boolean;
  /** El número del primer compás. */
  primero?: number;
}) {
  const { cuerdas } = d;
  const arriba = cuerdas[0];
  const abajo = cuerdas[5];
  const fin = r.compases[r.compases.length - 1];
  return (
    <>
      {!sinCuerdas &&
        cuerdas.map((y) => (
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
              {c.k + primero}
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
    </>
  );
}

export function NotasDelRenglon(p: {
  r: Renglon;
  notas: readonly NotaToma[];
  /** La semicorchea que suena, o null. */
  donde: number | null;
  elegida?: number | null;
  alElegir?: (i: number) => void;
}) {
  const { r, notas, donde, alElegir } = p;
  return (
    <>
      {r.notas.map((n) => {
        const e = notas[n.i];
        const on = donde != null && e.b <= donde && donde < e.b + e.d;
        const elegida = n.i == p.elegida;
        return (
          <g
            key={n.i}
            className={cn(alElegir && "cursor-pointer", e.mu && "opacity-70")}
            onClick={
              alElegir &&
              ((ev) => {
                ev.stopPropagation();
                alElegir(n.i);
              })
            }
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
    </>
  );
}
