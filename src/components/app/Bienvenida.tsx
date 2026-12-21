"use client";

/*
 * La primera visita: una bienvenida que ofrece cuatro formas de empezar y,
 * la primera vez que se entra en cada modo, una línea que dice de qué se
 * trata con Empezar a mano (en Libre, además, una primera misión con un
 * ejemplo para escuchar). Va en el lugar de la consigna, arriba a la derecha,
 * así no tapa el mástil. Se cierra con la X, no vuelve sola y se vuelve a
 * abrir desde la Ayuda.
 */
import { Ear, Play, X } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import {
  cerrarBienvenida,
  marcarVisto,
  NOMBRE_DEL_MODO,
  useZapada,
  yaVisto,
  type ModoDePractica,
} from "@/estado/zapada";
import { cn } from "@/lib/utils";

/** Las cuatro formas de empezar, en el orden de los modos. */
export const OPCIONES: readonly {
  modo: ModoDePractica;
  nombre: string;
  texto: string;
}[] = [
  { modo: "libre", nombre: "Improvisar", texto: "Tocá lo que quieras" },
  { modo: "preg", nombre: "Aprender frases", texto: "Escuchá y contestá" },
  { modo: "solo", nombre: "Armar un solo", texto: "Hasta un clímax" },
  { modo: "riff", nombre: "Crear un riff", texto: "Una idea que vuelve" },
];

/** La línea de cada modo, la primera vez que se entra. */
export const LINEA_DEL_MODO: Record<ModoDePractica, string> = {
  libre:
    "La banda suena y vos tocás encima, acá o en tu guitarra. Las cuerdas que bajan son lugares para descansar.",
  preg: "La página toca una frase de dos compases y vos le contestás en los dos siguientes.",
  solo: "Un solo en cinco partes que sube hasta el clímax y vuelve. La curva de abajo te dice en qué parte estás.",
  riff: "Una idea corta que se repite. Cambiá una pieza por vez hasta que suene a vos.",
};

/** La primera misión, en Libre. */
export const MISION = "Hacé una frase de tres notas y terminá en reposo.";

export type Tarjeta = "bienvenida" | "modo" | null;

/**
 * Qué tarjeta va arriba del mástil: la bienvenida, la línea del modo (con la
 * banda parada y solo la primera vez) o ninguna.
 */
export function tarjetaDe(o: {
  bv: boolean;
  vis: string;
  modo: string;
  corriendo: boolean;
  foco: boolean;
}): Tarjeta {
  if (o.foco || o.modo == "base" || o.corriendo) return null;
  if (!o.bv) return "bienvenida";
  return yaVisto(o.vis, o.modo as ModoDePractica) ? null : "modo";
}

export function useTarjeta(): Tarjeta {
  const bv = useZapada((s) => s.bv);
  const vis = useZapada((s) => s.vis);
  const modo = useZapada((s) => s.mode);
  const corriendo = usePantalla((s) => s.progreso >= 0 || s.cuenta != null);
  const foco = usePantalla((s) => s.foco);
  return tarjetaDe({ bv, vis, modo, corriendo, foco });
}

const CAJA =
  "pointer-events-auto w-[min(360px,100%)] rounded-2xl bg-deep/90 px-3.5 py-3 text-[15px] leading-snug shadow-lg ring-1 ring-line max-[620px]:px-3 max-[620px]:py-2.5 max-[620px]:text-sm apaisada:px-3 apaisada:py-2 apaisada:text-sm";

const CERRAR =
  "-my-1 -mr-1.5 inline-flex size-8 min-h-0 flex-none items-center justify-center rounded-full bg-transparent p-0 text-ink/70 hover:bg-field hover:text-ink";

export function Bienvenida({ className }: { className?: string }) {
  const tarjeta = useTarjeta();
  const modo = useZapada((s) => s.mode);
  const corriendo = usePantalla((s) => s.progreso >= 0);
  // arrancar la banda ya es empezar: la bienvenida y la línea del modo
  // quedan vistas
  useEffect(() => {
    if (!corriendo || modo == "base") return;
    marcarVisto(modo);
    cerrarBienvenida();
  }, [corriendo, modo]);
  // con la misión de Libre cumplida, su tarjeta ya no hace falta
  const cumplida = useZapada((s) => s.pis.includes("m"));
  useEffect(() => {
    if (cumplida) marcarVisto("libre");
  }, [cumplida]);
  if (tarjeta == "bienvenida") return <Inicio className={className} />;
  if (tarjeta == "modo" && modo != "base")
    return <PrimeraVez modo={modo} className={className} />;
  return null;
}

function Inicio({ className }: { className?: string }) {
  return (
    <section
      id="bienvenida"
      aria-labelledby="bienvenida-t"
      className={cn(CAJA, className)}
    >
      <div className="flex items-center gap-2">
        <h2
          id="bienvenida-t"
          className="min-w-0 flex-1 font-sans text-[15px] leading-snug font-semibold text-moon max-[620px]:text-sm apaisada:text-sm"
        >
          ¿Por dónde empezás?
        </h2>
        <button
          type="button"
          aria-label="Cerrar la bienvenida"
          title="Cerrar (vuelve desde Ayuda)"
          className={CERRAR}
          onClick={() => cerrarBienvenida()}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 max-[620px]:mt-1.5 apaisada:mt-1.5">
        {OPCIONES.map((o) => (
          <button
            key={o.modo}
            type="button"
            className="flex min-h-11 flex-col items-start justify-center rounded-xl bg-field px-3 py-1.5 text-start leading-tight transition-colors hover:bg-field/75"
            onClick={() => cerrarBienvenida(o.modo)}
          >
            <b className="font-semibold text-ink">{o.nombre}</b>
            <span className="text-sm text-ink/75 max-[620px]:hidden apaisada:hidden">
              {o.texto}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function PrimeraVez({
  modo,
  className,
}: {
  modo: ModoDePractica;
  className?: string;
}) {
  const libre = modo == "libre";
  return (
    <section
      id="primera-vez"
      aria-labelledby="primera-vez-t"
      className={cn(CAJA, className)}
    >
      <div className="flex items-center gap-2">
        <h2
          id="primera-vez-t"
          className="min-w-0 flex-1 font-sans text-[15px] leading-snug font-semibold text-moon max-[620px]:text-sm apaisada:text-sm"
        >
          {libre ? "Tu primera misión" : NOMBRE_DEL_MODO[modo]}
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          className={CERRAR}
          onClick={() => marcarVisto(modo)}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <p className="mt-0.5 text-ink/90">
        {libre ? MISION : LINEA_DEL_MODO[modo]}
      </p>
      {libre && (
        <p className="mt-0.5 text-ink/75 max-[620px]:hidden apaisada:hidden">
          Las notas claras, donde la cuerda baja, son reposo.
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Button
          type="button"
          variant="coral"
          size="pildora"
          onClick={() => acciones.tocar()}
        >
          <Play aria-hidden className="size-4" />
          Empezar
        </Button>
        {libre && (
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => acciones.oirMision()}
          >
            <Ear aria-hidden className="size-4" />
            Escuchar ejemplo
          </Button>
        )}
      </div>
    </section>
  );
}
