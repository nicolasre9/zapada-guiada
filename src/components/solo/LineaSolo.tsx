"use client";

/*
 * En Solo, siempre a la vista en el bloque de abajo: las cinco partes en una
 * línea de tiempo (la que suena, con su avance), en qué compás va y repetir
 * una parte. Tocando una parte con la banda parada, se elige; el mapa grande,
 * con la curva de energía, queda más abajo como detalle (MapaSolo.tsx).
 *
 * En una pantalla grande va en la franja del modo, en la barra (así el mástil
 * mide lo mismo que en los otros modos); en una compacta, en su propia fila.
 */
import { Play, Repeat } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SECCIONES_SOLO, VUELTAS_POR_SECCION } from "@/core";
import { usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { useSolo, type EstadoSolo } from "@/estado/solo";
import { useZapada } from "@/estado/zapada";
import { useMedia } from "@/lib/pantalla";
import { cn } from "@/lib/utils";

/** Compases por vuelta (una vuelta son cuatro compases). */
const POR_VUELTA = 4;

export interface Avance {
  /** La parte que suena o la elegida. */
  parte: number;
  /** Cuánto de esa parte ya sonó (0 a 1). */
  enLaParte: number;
  /** "compás 3 de 20", o null con la banda parada. */
  compas: { n: number; de: number } | null;
}

/**
 * Por dónde va el solo: la parte, cuánto de ella sonó y en qué compás va. Si
 * se practica una parte sola, el compás se cuenta dentro de esa parte.
 */
export function avanceDelSolo(
  s: Pick<EstadoSolo, "seccion" | "elegida" | "practicando" | "progreso">,
  len: number,
): Avance {
  const L = VUELTAS_POR_SECCION[len ? 1 : 0];
  const total = L.reduce((a, b) => a + b, 0);
  // al terminar el solo, la sesión publica un progreso enorme (1000)
  const parada =
    s.progreso < 0 ||
    s.progreso >= 1e3 ||
    (!s.practicando && s.progreso >= total);
  if (parada) return { parte: s.seccion, enLaParte: 0, compas: null };
  if (s.practicando) {
    const largo = L[s.elegida];
    const x = s.progreso % largo;
    return {
      parte: s.elegida,
      enLaParte: x / largo,
      compas: { n: Math.floor(x * POR_VUELTA) + 1, de: largo * POR_VUELTA },
    };
  }
  let desde = 0;
  let parte = 0;
  while (parte < L.length - 1 && s.progreso >= desde + L[parte])
    desde += L[parte++];
  return {
    parte,
    enLaParte: Math.min(1, (s.progreso - desde) / L[parte]),
    compas: {
      n: Math.floor(s.progreso * POR_VUELTA) + 1,
      de: total * POR_VUELTA,
    },
  };
}

export function LineaSolo({ enLaBarra }: { enLaBarra?: boolean }) {
  // sin lugar para los nombres de las partes: solo el de la que suena
  const angosta = useMedia(
    enLaBarra ? "(max-width: 1179px)" : "(max-width: 620px)",
  );
  const len = useZapada((s) => s.len);
  const solo = useSolo((s) => s);
  const corriendo = usePantalla((s) => s.tocar != "Empezar");
  const L = VUELTAS_POR_SECCION[len ? 1 : 0];
  const a = avanceDelSolo(solo, len);
  // con la banda tocando el solo entero no se salta de parte (ver sesión)
  const puedeElegir = !corriendo || solo.practicando;
  const nombre = SECCIONES_SOLO[a.parte].n;
  const practicar = solo.practicando
    ? "Salir del bucle"
    : `Practicar ${nombre.toLowerCase()} en bucle`;
  return (
    <div
      id="lsolo"
      className={cn(
        "flex items-center",
        angosta ? "gap-2" : "gap-3",
        enLaBarra ? "flex-1" : "pt-2",
      )}
    >
      <div
        role="group"
        aria-label="Partes del solo"
        className="flex min-w-0 flex-1 gap-1"
      >
        {L.map((v, i) => {
          const esta = i == a.parte;
          return (
            <button
              key={i}
              type="button"
              aria-pressed={esta}
              aria-disabled={!puedeElegir || undefined}
              title={
                puedeElegir
                  ? `Elegir ${SECCIONES_SOLO[i].n.toLowerCase()}`
                  : "Para elegir una parte, pará la banda o repetí esta"
              }
              style={{ flexGrow: v }}
              className={cn(
                "relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-md px-1 text-sm font-semibold transition-colors",
                angosta && !enLaBarra ? "h-7" : "h-9",
                esta
                  ? "bg-moon/25 text-moon"
                  : "bg-field/60 text-soft hover:text-ink",
                !puedeElegir && "cursor-default",
              )}
              onClick={() => puedeElegir && acciones.elegirSeccion(i)}
            >
              {esta && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-moon/35"
                  style={{ width: `${a.enLaParte * 100}%` }}
                />
              )}
              <span className={angosta ? "sr-only" : "relative block truncate"}>
                {SECCIONES_SOLO[i].n}
              </span>
            </button>
          );
        })}
      </div>
      <span
        aria-live="off"
        className={cn(
          "flex-none whitespace-nowrap text-ink/90 tabular-nums",
          angosta ? "text-sm" : "text-[15px]",
        )}
      >
        {angosta && <b className="font-semibold text-moon">{nombre} </b>}
        {a.compas ? (
          <>
            compás {a.compas.n}{" "}
            <span className="text-soft">de {a.compas.de}</span>
          </>
        ) : (
          <span className="text-soft">
            {L.reduce((x, y) => x + y, 0) * POR_VUELTA} compases
          </span>
        )}
      </span>
      <Button
        type="button"
        id="rep"
        variant="borde"
        size="pildora"
        className={cn(
          "h-9 flex-none text-[15px]",
          angosta ? "w-9 px-0" : "px-3",
        )}
        aria-label={practicar}
        aria-pressed={solo.practicando}
        title={
          solo.practicando
            ? "Salir del bucle: vuelve al solo entero (Parar es otra cosa)"
            : `Hace sonar ${nombre.toLowerCase()} en bucle, hasta que salgas o pares`
        }
        onClick={() => acciones.practicarSeccion()}
      >
        {/* el ▶ avisa que suena; en el bucle, el botón es para salir */}
        {solo.practicando ? (
          <Repeat aria-hidden />
        ) : (
          <Play aria-hidden className="fill-current" />
        )}
        {!angosta && (enLaBarra && !solo.practicando ? "En bucle" : practicar)}
      </Button>
    </div>
  );
}
