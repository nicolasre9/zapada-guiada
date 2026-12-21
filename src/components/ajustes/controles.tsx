"use client";

/*
 * Controles de los paneles: pestañas, botones segmentados, casillas,
 * deslizadores, desplegables y las piezas del cuerpo (secciones, campos y
 * notas al pie). Todos con Tailwind, en la estética de la app.
 */
import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Las pestañas de arriba de un panel: una pista con el botón elegido en luna. */
export function Pestanas<const T extends string>(p: {
  etiqueta: string;
  valor: T;
  opciones: readonly (readonly [T, string])[];
  onCambio(v: T): void;
  /** Con muchas opciones: en una pantalla angosta, letra más chica. */
  compactas?: boolean;
}) {
  return (
    <div className="border-b border-line px-5 pb-3">
      <div
        role="group"
        aria-label={p.etiqueta}
        className="flex gap-0.5 rounded-full bg-sea p-1"
      >
        {p.opciones.map(([v, n]) => (
          <button
            key={v}
            type="button"
            aria-pressed={p.valor == v}
            onClick={() => p.onCambio(v)}
            className={cn(
              "min-h-10 flex-1 rounded-full bg-transparent px-2 py-0 text-[15px] text-ink/85 transition-colors hover:bg-field/70 hover:text-ink aria-pressed:bg-moon aria-pressed:text-[#132628]",
              p.compactas && "max-[480px]:px-1 max-[480px]:text-[13px]",
            )}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Opciones sueltas, de a una elegida (o varias, si se pasa `pulsado`). */
export function Segmentado<const T extends string | number>(p: {
  etiqueta: string;
  valor: T;
  opciones: readonly (readonly [T, string])[];
  onCambio(v: T): void;
  id?: string;
  /** Si una opción está prendida; por defecto, si es el valor. */
  pulsado?(v: T): boolean;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-wrap gap-1.5", p.className)}
      id={p.id}
      role="group"
      aria-label={p.etiqueta}
    >
      {p.opciones.map(([v, n]) => (
        <Button
          key={v}
          type="button"
          variant="campo"
          size="pildora"
          aria-pressed={p.pulsado ? p.pulsado(v) : p.valor == v}
          onClick={() => p.onCambio(v)}
        >
          {n}
        </Button>
      ))}
    </div>
  );
}

export function Casilla(p: {
  marcada: boolean;
  onCambio(v: boolean): void;
  children: ReactNode;
  id?: string;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
      <input
        type="checkbox"
        id={p.id}
        checked={p.marcada}
        onChange={(e) => p.onCambio(e.target.checked)}
        className="size-5.5 flex-none accent-moon"
      />
      {p.children}
    </label>
  );
}

/** Deslizador con nombre y valor arriba (como los de dificultad). */
export function Deslizador(p: {
  id: string;
  nombre: ReactNode;
  valor: number;
  texto: ReactNode;
  min: number;
  max: number;
  onCambio(v: number): void;
}) {
  return (
    <label className="mt-2.5 block" htmlFor={p.id}>
      <span className="flex justify-between gap-2.5">
        {p.nombre}{" "}
        <b className="text-right font-semibold text-moon">{p.texto}</b>
      </span>
      <input
        id={p.id}
        type="range"
        min={p.min}
        max={p.max}
        value={p.valor}
        onChange={(e) => p.onCambio(+e.target.value)}
      />
    </label>
  );
}

/** Deslizador de la mezcla: nombre a la izquierda. */
export function Mezcla(p: {
  id: string;
  nombre: ReactNode;
  valor: number;
  min: number;
  max: number;
  onCambio(v: number): void;
}) {
  return (
    <label
      className="grid grid-cols-[118px_minmax(0,1fr)] items-center"
      htmlFor={p.id}
    >
      <span>{p.nombre}</span>
      <input
        id={p.id}
        type="range"
        min={p.min}
        max={p.max}
        value={p.valor}
        onChange={(e) => p.onCambio(+e.target.value)}
      />
    </label>
  );
}

/** Caja de texto o desplegable: borde agua, fondo del mar. */
export const CAJA =
  "min-h-11.5 w-full rounded-[10px] border-[1.5px] border-[#7fa9a9] bg-sea px-3 py-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

export function Desplegable({ className, ...p }: ComponentProps<"select">) {
  return <select className={cn(CAJA, className)} {...p} />;
}

/** El cuerpo de un panel: lo que se desplaza. */
export function Cuerpo({
  ref,
  children,
}: {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4.5 pb-8"
    >
      {children}
    </div>
  );
}

/** Un grupo de ajustes; del segundo en adelante, con una raya arriba. */
export function Seccion({ className, ...p }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "space-y-3 [section+&]:mt-6.5 [section+&]:border-t [section+&]:border-line [section+&]:pt-5.5",
        className,
      )}
      {...p}
    />
  );
}

export const Subtitulo = (p: { children: ReactNode }) => (
  <h3 className="text-[17px] leading-snug font-semibold">{p.children}</h3>
);

/** Texto de ayuda, más chico y suave. */
export function Nota({ className, ...p }: ComponentProps<"p">) {
  return <p className={cn("text-[15px] text-soft", className)} {...p} />;
}

/** Un ajuste con su nombre arriba y, si hace falta, una explicación abajo. */
export function Campo(p: {
  titulo: string;
  children: ReactNode;
  ayuda?: ReactNode;
  id?: string;
  /** Si es un <label> (para un desplegable sin id). */
  etiqueta?: boolean;
}) {
  const Caja = p.etiqueta ? "label" : "div";
  return (
    <Caja className="block" id={p.id}>
      <span className="mb-1.5 block text-sm font-semibold text-soft">
        {p.titulo}
      </span>
      {p.children}
      {p.ayuda && <Nota className="mt-2">{p.ayuda}</Nota>}
    </Caja>
  );
}

/** Enlace a otro sitio, en luna. */
export const Enlace = (p: { href: string; children: ReactNode }) => (
  <a
    href={p.href}
    target="_blank"
    rel="noopener"
    className="text-moon underline underline-offset-2"
  >
    {p.children}
  </a>
);

/** Una parte que se abre y se cierra, con el título grande y una flecha. */
export function Plegable({
  titulo,
  children,
  className,
  ...p
}: { titulo: ReactNode } & ComponentProps<"details">) {
  return (
    <details
      className={cn("group/pl mt-5.5 border-t border-line pt-1.5", className)}
      {...p}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 py-2.5 font-display text-[22px] leading-tight focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown
          aria-hidden
          className="size-5 text-soft transition-transform group-open/pl:rotate-180"
        />
      </summary>
      {children}
    </details>
  );
}
