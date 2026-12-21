"use client";

/*
 * La toma abierta: su nombre (se puede cambiar), escucharla a tempo o lenta,
 * repetirla, duplicarla, verla por compases o corrida, su tablatura y el
 * editor. El teclado edita mientras el foco está en la toma (salvo en el
 * nombre). Al abrirla, el foco y la vista van a ella; al cerrarla, a la lista.
 */
import { Copy, Pause, Play, Repeat, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CAJA } from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import type { Toma } from "@/core";
import { acciones } from "@/estado/puente";
import { ESCUCHAR_LENTA } from "@/estado/tablatura";
import { abrirToma, alternarRepetir, tiendaToma, useToma } from "@/estado/toma";
import { MAX_TOMAS, duplicarToma, renombrarToma } from "@/estado/tomas";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import { EditorToma } from "./EditorToma";
import { TabToma } from "./TabToma";
import { olvidarCifra, teclear } from "./teclado";
import { detalleDeToma } from "./textos";

export function VistaToma({ toma }: { toma: Toma }) {
  const suena = useToma((s) => s.suena == toma.id);
  const lenta = useToma((s) => s.lenta);
  const repetir = useToma((s) => s.repetir);
  const escuchar = (l: boolean) => {
    if (suena && lenta == l) acciones.pararToma();
    else acciones.escucharToma(toma.id, l);
  };
  const duplicar = () => {
    const copia = duplicarToma(toma.id);
    if (copia) abrirToma(copia.id);
    else
      tiendaToma.setState({
        aviso: `No se pudo duplicar: ya tenés ${MAX_TOMAS} tomas. Borrá alguna para hacer lugar.`,
      });
  };
  const cerrar = () => {
    if (suena) acciones.pararToma();
    abrirToma(null);
    document.getElementById("tm-lista")?.focus();
  };
  // al abrirla (o abrir la copia), el foco y la vista van a la toma
  const seccion = useRef<HTMLElement>(null);
  useEffect(() => {
    seccion.current?.focus({ preventScroll: true });
    seccion.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    return olvidarCifra;
  }, [toma.id]);
  return (
    <section
      ref={seccion}
      tabIndex={-1}
      aria-labelledby="tm-titulo"
      // el editor tiene su propio teclado (teclado.ts): sin atajos de la app
      data-sin-atajos
      className="mt-3 scroll-mt-4 rounded-2xl bg-deep px-4 pt-3 pb-4 outline-none"
      onKeyDown={(e) => {
        const en = e.target as HTMLElement;
        if (en.closest("input,textarea,select")) return;
        // en la toma, la barra espaciadora la escucha (no arranca la banda)
        if (e.key == " " && !en.closest("button,summary")) {
          e.preventDefault();
          e.stopPropagation();
          escuchar(false);
          return;
        }
        const usada = teclear({
          key: e.key,
          ctrl: e.ctrlKey || e.metaKey,
          shift: e.shiftKey,
          alt: e.altKey,
        });
        if (usada) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 id="tm-titulo" className="sr-only">
            {toma.n}
          </h3>
          <Nombre key={toma.id + toma.n} toma={toma} />
          <p className="mt-1 text-[15px] text-soft">
            {detalleDeToma(toma)} · {toma.cancion.n}
          </p>
        </div>
        <Button
          type="button"
          variant="borde"
          size="pildora-icon"
          className="size-11"
          aria-label="Cerrar la toma"
          onClick={cerrar}
        >
          <X aria-hidden />
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="campo"
          size="pildora"
          aria-pressed={suena && !lenta}
          onClick={() => escuchar(false)}
        >
          {suena && !lenta ? <Pause aria-hidden /> : <Play aria-hidden />}
          {suena && !lenta ? "Parar" : "Escuchar"}
        </Button>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          aria-pressed={suena && lenta}
          onClick={() => escuchar(true)}
        >
          {suena && lenta ? "Parar" : ESCUCHAR_LENTA}
        </Button>
        <Button
          type="button"
          variant="borde"
          size="pildora"
          aria-pressed={repetir}
          onClick={alternarRepetir}
        >
          <Repeat aria-hidden />
          Repetir
        </Button>
        <Button type="button" variant="borde" size="pildora" onClick={duplicar}>
          <Copy aria-hidden />
          Duplicar
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Leyenda />
        <Vista />
      </div>
      <div
        tabIndex={0}
        role="group"
        aria-label="Tablatura de la toma. Con las flechas elegís una nota; la explicación está en Atajos de teclado."
        aria-describedby="tm-editor"
        className="mt-1 max-h-[55vh] [scrollbar-width:thin] overflow-y-auto rounded-lg focus-visible:outline-2 focus-visible:outline-white"
      >
        <TabToma toma={toma} />
      </div>
      <EditorToma toma={toma} />
    </section>
  );
}

/** El nombre, editable: se guarda al salir del campo o con Enter. */
function Nombre({ toma }: { toma: Toma }) {
  const [texto, setTexto] = useState(toma.n);
  const guardar = () => {
    if (texto.trim() && texto.trim() != toma.n) renombrarToma(toma.id, texto);
    else setTexto(toma.n);
  };
  return (
    <label className="block">
      <span className="sr-only">Nombre de la toma</span>
      <input
        className={cn(CAJA, "font-semibold")}
        value={texto}
        maxLength={80}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key == "Enter") (e.target as HTMLInputElement).blur();
          if (e.key == "Escape") {
            setTexto(toma.n);
            requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
          }
        }}
      />
    </label>
  );
}

/** Por compases (con los acordes) o corrida (todo seguido, sin compases). */
function Vista() {
  const tv = useZapada((s) => s.tv);
  const opciones = [
    ["compases", "Por compases"],
    ["corrida", "Corrida"],
  ] as const;
  return (
    <div role="group" aria-label="Cómo se ve" className="flex gap-1.5">
      {opciones.map(([v, texto]) => (
        <Button
          key={v}
          type="button"
          variant="borde"
          size="pildora"
          className="h-9 px-3 text-[15px]"
          aria-pressed={tv == v}
          onClick={() => cambiar({ tv: v })}
        >
          {texto}
        </Button>
      ))}
    </div>
  );
}

function Leyenda() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-soft">
      <span>
        <b className="rounded-[5px] bg-field px-1 text-ink">7</b> lo que tocaste
      </span>
      <span>
        <b className="text-aqua">7</b> lo que improvisó la página
      </span>
    </p>
  );
}
