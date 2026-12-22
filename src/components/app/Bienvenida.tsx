"use client";

/*
 * La primera visita: una bienvenida que ofrece cuatro formas de empezar y,
 * la primera vez que se entra en cada modo, una línea que dice de qué se
 * trata (en Libre, una primera misión con un ejemplo para escuchar). Va en el
 * lugar de la consigna (ver tarjeta.ts), que la sigue al empezar. Empezar hay
 * uno solo, el de la barra. Se cierra con la X, no vuelve sola y se vuelve a
 * abrir desde la Ayuda.
 */
import { ArrowDown, Ear, X } from "lucide-react";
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
import { MISION } from "@/motor/rondas";

import { CERRAR, TARJETA } from "./tarjeta";

/** Las cuatro formas de empezar, en el orden de los modos. */
export const OPCIONES: readonly {
  modo: ModoDePractica;
  nombre: string;
  /** Para que entren las cuatro en un renglón. */
  corto: string;
  texto: string;
}[] = [
  {
    modo: "libre",
    nombre: "Improvisar",
    corto: "Improvisar",
    texto: "Tocá lo que quieras",
  },
  {
    modo: "preg",
    nombre: "Aprender frases",
    corto: "Frases",
    texto: "Escuchá y contestá",
  },
  {
    modo: "solo",
    nombre: "Armar un solo",
    corto: "Solo",
    texto: "Hasta un clímax",
  },
  {
    modo: "riff",
    nombre: "Crear un riff",
    corto: "Riff",
    texto: "Una idea que vuelve",
  },
];

/** La línea de cada modo, la primera vez que se entra. */
export const LINEA_DEL_MODO: Record<ModoDePractica, string> = {
  libre: MISION[1],
  preg: "La página toca una frase de dos compases y vos contestás en los dos que siguen.",
  solo: "Cinco partes que suben hasta el clímax y vuelven. Abajo ves en qué parte estás.",
  riff: "Una idea corta que se repite. Cambiá una pieza por vez hasta que suene a vos.",
};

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
  // en la cuenta de entrada sigue: la consigna la reemplaza en el primer compás
  const corriendo = usePantalla((s) => s.progreso >= 0);
  const foco = usePantalla((s) => s.foco);
  return tarjetaDe({ bv, vis, modo, corriendo, foco });
}

export function Bienvenida({ fina }: { fina: boolean }) {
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
  if (tarjeta == "bienvenida") return <Inicio fina={fina} />;
  if (tarjeta == "modo" && modo != "base")
    return <PrimeraVez modo={modo} fina={fina} />;
  return null;
}

function Inicio({ fina }: { fina: boolean }) {
  return (
    <section
      id="bienvenida"
      aria-labelledby="bienvenida-t"
      className={cn(
        TARJETA,
        fina ? "flex h-11 items-center gap-1 rounded-xl pr-2" : "px-3.5 py-2.5",
      )}
    >
      <div className={cn("flex items-center gap-2", fina && "order-2")}>
        <h2
          id="bienvenida-t"
          className={cn(
            "min-w-0 flex-1 font-sans text-[15px] leading-snug font-semibold text-moon",
            fina && "sr-only",
          )}
        >
          ¿Por dónde empezás?
        </h2>
        <button
          type="button"
          aria-label="Cerrar la bienvenida"
          title="Cerrar (vuelve desde Ayuda)"
          className={cn(CERRAR, fina && "mr-0")}
          onClick={() => cerrarBienvenida()}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <div
        className={cn(
          "gap-1.5",
          fina ? "flex h-full flex-1 gap-1" : "mt-1.5 grid grid-cols-2",
        )}
      >
        {OPCIONES.map((o) => (
          <button
            key={o.modo}
            type="button"
            title={o.texto}
            aria-label={`${o.nombre}: ${o.texto}`}
            className={cn(
              "rounded-xl bg-field font-semibold text-ink transition-colors hover:bg-field/75",
              fina
                ? "h-11 flex-auto px-1.5 text-sm"
                : "min-h-11 px-3 py-0 text-start",
            )}
            onClick={() => cerrarBienvenida(o.modo)}
          >
            {fina ? o.corto : o.nombre}
          </button>
        ))}
      </div>
    </section>
  );
}

function PrimeraVez({ modo, fina }: { modo: ModoDePractica; fina: boolean }) {
  const libre = modo == "libre";
  const titulo = libre ? MISION[0] : NOMBRE_DEL_MODO[modo];
  const cerrar = (
    <button
      type="button"
      aria-label="Cerrar"
      className={cn(CERRAR, fina && "my-0")}
      onClick={() => marcarVisto(modo)}
    >
      <X aria-hidden className="size-4" />
    </button>
  );
  const ejemplo = libre && (
    <Button
      type="button"
      variant="campo"
      size="pildora"
      aria-label="Escuchar un ejemplo"
      title="Escuchar un ejemplo"
      className={cn(
        "min-h-0",
        fina ? "size-9 flex-none px-0" : "h-9 px-3 text-[15px]",
      )}
      onClick={() => acciones.oirMision()}
    >
      <Ear aria-hidden className="size-4" />
      {!fina && "Escuchar un ejemplo"}
    </Button>
  );
  if (fina)
    return (
      <section
        id="primera-vez"
        aria-label={titulo}
        className={cn(
          TARJETA,
          "flex h-11 items-center gap-1.5 rounded-xl px-3",
        )}
      >
        <p className="line-clamp-2 max-w-none flex-1 text-sm leading-[1.25] text-ink/90">
          {LINEA_DEL_MODO[modo]}
        </p>
        {ejemplo}
        {cerrar}
      </section>
    );
  return (
    <section
      id="primera-vez"
      aria-labelledby="primera-vez-t"
      className={cn(TARJETA, "px-3.5 py-2.5")}
    >
      <div className="flex items-center gap-2">
        <h2
          id="primera-vez-t"
          className="min-w-0 flex-1 font-sans text-[15px] leading-snug font-semibold text-moon"
        >
          {titulo}
        </h2>
        {cerrar}
      </div>
      <p className="mt-0.5 line-clamp-3 max-w-none text-ink/90">
        {LINEA_DEL_MODO[modo]}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-moon">
          Dale a Empezar
          <ArrowDown aria-hidden className="size-4" />
        </span>
        {ejemplo}
      </div>
    </section>
  );
}
