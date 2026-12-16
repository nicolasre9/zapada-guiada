"use client";

/*
 * Controles del panel: botones segmentados, casillas y deslizadores. Usan las
 * clases de la app original (seg, ck, dx, mx) para verse igual que el resto
 * mientras se migra.
 */
import type { ReactNode } from "react";

export function Segmentado<const T extends string | number>(p: {
  etiqueta: string;
  valor: T;
  opciones: readonly (readonly [T, string])[];
  onCambio(v: T): void;
  id?: string;
}) {
  return (
    <div className="seg" id={p.id} role="group" aria-label={p.etiqueta}>
      {p.opciones.map(([v, n]) => (
        <button
          key={v}
          type="button"
          aria-pressed={p.valor == v}
          onClick={() => p.onCambio(v)}
        >
          {n}
        </button>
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
    <label className="ck">
      <input
        type="checkbox"
        id={p.id}
        checked={p.marcada}
        onChange={(e) => p.onCambio(e.target.checked)}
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
    <label className="dx" htmlFor={p.id}>
      <span>
        {p.nombre} <b>{p.texto}</b>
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
    <label className="mx" htmlFor={p.id}>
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
