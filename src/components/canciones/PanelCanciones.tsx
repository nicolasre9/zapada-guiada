"use client";

/*
 * El selector de canciones: se abre al tocar el nombre de la canción, arriba
 * a la izquierda, en cualquier modo. Las propias primero y las incluidas por
 * género, con su tono y su tempo; se pueden buscar y escuchar antes de
 * elegirlas. Desde acá también se empieza una canción nueva o se edita la de
 * ahora.
 */
import { Pencil, Play, Plus, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { CAJA, Cuerpo, Nota } from "@/components/ajustes/controles";
import {
  buscarTemas,
  gruposDeTemas,
  textoDelTempo,
  type TemaDeLaLista,
} from "@/components/ajustes/textos";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { cerrarPanel, usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { editarCancion, useZapada } from "@/estado/zapada";

/** Cierra el selector y devuelve el foco al nombre de la canción. */
function cerrar() {
  cerrarPanel();
  document.getElementById("sn")?.focus({ preventScroll: true });
}

export function PanelCanciones() {
  const abierto = usePantalla((s) => s.panel == "pc1");
  const song = useZapada((s) => s.song);
  const mis = useZapada((s) => s.mis);
  const nn = useZapada((s) => s.nn);
  const bpm = useZapada((s) => s.bpm);
  const [busqueda, setBusqueda] = useState("");
  const caja = useRef<HTMLInputElement>(null);
  const id = useId();

  // al abrirse, con teclado y mouse, el foco va a la búsqueda (en el celular
  // no, para que el teclado no tape la lista). Va después del foco que pone
  // el panel al abrirse. La búsqueda arranca vacía: Paneles lo monta de nuevo
  // cada vez que se abre.
  useEffect(() => {
    if (!abierto) return;
    if (!matchMedia("(pointer: fine)").matches) return;
    const t = setTimeout(() => caja.current?.focus({ preventScroll: true }));
    return () => clearTimeout(t);
  }, [abierto]);

  const grupos = buscarTemas(gruposDeTemas(mis, nn), busqueda);
  const elegir = (v: string) => {
    if (v != song.id) acciones.elegirTema(v);
    cerrar();
  };

  return (
    <>
      <div className="space-y-3 border-b border-line px-5 pb-3.5">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => {
              acciones.nuevaCancion();
              editarCancion();
              cerrarPanel();
            }}
          >
            <Plus aria-hidden />
            Nueva canción
          </Button>
          <Button
            type="button"
            variant="borde"
            size="pildora"
            onClick={() => {
              editarCancion();
              cerrarPanel();
            }}
          >
            <Pencil aria-hidden />
            Editar esta
          </Button>
        </div>
        <div className="relative">
          <label htmlFor={id} className="sr-only">
            Buscar canción
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-soft"
          />
          <input
            ref={caja}
            id={id}
            type="search"
            autoComplete="off"
            placeholder="Buscar por nombre, tono o género"
            className={cn(CAJA, "pl-9")}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={(e) => {
              // Enter elige la primera que coincide
              const primera = grupos[0]?.temas[0];
              if (e.key == "Enter" && busqueda.trim() && primera) {
                e.preventDefault();
                elegir(primera.valor);
              }
            }}
          />
        </div>
      </div>
      <Cuerpo>
        {!song.id && (
          <Nota className="mb-4">
            Ahora suena <b className="text-ink">{song.n}</b> a {bpm} BPM, sin
            guardar. Si elegís otra, la recuperás con Deshacer.
          </Nota>
        )}
        {grupos.length == 0 && (
          <Nota role="status">No hay canciones con “{busqueda.trim()}”.</Nota>
        )}
        {grupos.map((g) => (
          <section key={g.nombre} className="[&+&]:mt-5">
            <h3 className="mb-1.5 text-sm font-semibold text-soft">
              {g.nombre}
            </h3>
            <ul className="space-y-1">
              {g.temas.map((t) => (
                <Fila
                  key={t.valor}
                  t={t}
                  enUso={t.valor == song.id ? bpm : null}
                  onElegir={() => elegir(t.valor)}
                />
              ))}
            </ul>
          </section>
        ))}
      </Cuerpo>
    </>
  );
}

/** Una canción de la lista: elegirla, o escucharla antes. */
function Fila(p: {
  t: TemaDeLaLista;
  /** Si es la de ahora, a qué tempo está. */
  enUso: number | null;
  onElegir(): void;
}) {
  const corriendo = usePantalla((s) => s.tocar != "Empezar");
  const { t } = p;
  const actual = p.enUso != null;
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        aria-current={actual ? "true" : undefined}
        className="flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-[10px] bg-transparent px-3 py-1.5 text-left transition-colors hover:bg-field/70 aria-[current]:bg-field"
        onClick={p.onElegir}
      >
        <span
          className={cn(
            "max-w-full truncate text-base font-semibold",
            actual && "text-moon",
          )}
        >
          {t.nombre}
        </span>
        <span className="text-sm text-soft">
          {t.tono} · {textoDelTempo(t.bpm, p.enUso)}
        </span>
      </button>
      <Button
        type="button"
        variant="borde"
        size="pildora-icon"
        className="size-11"
        aria-label={`Escuchar ${t.nombre}`}
        title={
          corriendo
            ? "Para escucharla, pará la banda"
            : "Escuchar los primeros acordes"
        }
        disabled={corriendo}
        onClick={() => acciones.escucharTema(t.valor)}
      >
        <Play aria-hidden className="fill-current" />
      </Button>
    </li>
  );
}
