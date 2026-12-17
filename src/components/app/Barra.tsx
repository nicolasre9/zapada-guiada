"use client";

/*
 * Lo que dice la página (debajo del mástil) y la barra con los botones de la
 * banda y las herramientas. Usan los ids y clases de la app original.
 */
import type { ReactNode } from "react";

import { useMicrofono } from "@/estado/microfono";
import { acciones } from "@/estado/puente";
import { alternarPanel, usePantalla, type PanelId } from "@/estado/pantalla";

export function Aviso() {
  const titulo = usePantalla((s) => s.titulo);
  const texto = usePantalla((s) => s.texto);
  return (
    <div id="say">
      <div className="in" aria-live="polite">
        <b id="s1">{titulo}</b>
        <p id="s2">{texto}</p>
      </div>
    </div>
  );
}

export function Barra() {
  const tocar = usePantalla((s) => s.tocar);
  const demo = usePantalla((s) => s.demo);
  const otra = usePantalla((s) => s.otra);
  const repetir = usePantalla((s) => s.repetir);
  const panel = usePantalla((s) => s.panel);
  const escuchando = useMicrofono((s) => s.escuchando);

  const herramienta = (
    id: string,
    p: PanelId,
    nombre: string,
    icono: ReactNode,
  ) => (
    <button
      type="button"
      id={id}
      title={nombre}
      aria-expanded={panel == p}
      aria-controls={p}
      onClick={() => alternarPanel(p)}
    >
      {icono}
      <span>{nombre}</span>
    </button>
  );

  return (
    <div id="bar">
      <div className="in">
        <button type="button" id="play" onClick={() => acciones.tocar()}>
          {tocar}
        </button>
        {demo.visible && (
          <button
            type="button"
            id="demo"
            aria-pressed={!!demo.activo}
            onClick={() => acciones.demo()}
          >
            {demo.texto}
          </button>
        )}
        {otra.visible && (
          <button type="button" id="next" onClick={() => acciones.otra()}>
            {otra.texto}
          </button>
        )}
        {repetir.visible && (
          <button
            type="button"
            id="hold"
            aria-pressed={!!repetir.activo}
            onClick={() => acciones.repetir()}
          >
            {repetir.texto}
          </button>
        )}
        <button type="button" id="zap" onClick={() => acciones.zapar()}>
          Zapar encima
        </button>
        <div id="tools">
          <button
            type="button"
            id="bm"
            title="Escucharme"
            aria-pressed={escuchando}
            onClick={() => acciones.alternarMicrofono()}
          >
            <Icono>
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
            </Icono>
            <span>Escucharme</span>
          </button>
          {herramienta(
            "bt",
            "pt1",
            "Afinador",
            <Icono>
              <path d="M8 3v6a4 4 0 0 0 8 0V3M12 13v8" />
            </Icono>,
          )}
          {herramienta(
            "bh",
            "ph1",
            "Ayuda",
            <Icono>
              <circle cx="12" cy="12" r="9.5" />
              <path d="M9.2 9.3a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2M12 17.2v.1" />
            </Icono>,
          )}
          {herramienta(
            "bs",
            "ps1",
            "Ajustes",
            <Icono>
              <path d="M3 7h9M18 7h3M3 17h3M12 17h9" />
              <circle cx="15" cy="7" r="3" />
              <circle cx="9" cy="17" r="3" />
            </Icono>,
          )}
        </div>
      </div>
    </div>
  );
}

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
