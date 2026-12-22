"use client";

/*
 * Mis creaciones: todo lo guardado en este navegador (tomas, riffs,
 * canciones propias y frases favoritas) en una sola lista, para encontrarlo
 * sin acordarse en qué modo se hizo. Cada cosa se abre en su modo; el menú de
 * cada fila la renombra, la baja a un archivo o la borra (con Deshacer). En
 * Tomas, además, lo último que se tocó y no se guardó. Abajo, la copia de
 * seguridad: bajarla a un archivo y sumarla de vuelta.
 */
import { Download, Ellipsis, Pencil, Trash2, Upload } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { nombreDelTono } from "@/components/ajustes/textos";
import {
  CAJA,
  Cuerpo,
  Nota,
  Pestanas,
  Seccion,
  Subtitulo,
} from "@/components/ajustes/controles";
import { SinGuardar } from "@/components/toma/SinGuardar";
import { irAToma } from "@/components/toma/TomaAbierta";
import { Button } from "@/components/ui/button";
import {
  archivoDeUna,
  copiaDeSeguridad,
  copiaDeUna,
  leerCopia,
  listaDeCreaciones,
  NOMBRE_DEL_TIPO,
  nombreDelArchivo,
  sumarCopia,
  type Copia as ArchivoDeCopia,
  type Creacion,
  type Filtro,
  type TipoDeCreacion,
} from "@/estado/creaciones";
import { borrarCreacion, renombrarCreacion } from "@/estado/manejar";
import { cerrarPanel, tiendaPantalla, usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { MAX_TOMAS, tiendaTomas, useTomas } from "@/estado/tomas";
import { cambiar, tiendaZapada, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import { focoEnLaLista } from "./AvisoDeBorrado";

const FILTROS = [
  ["todo", "Todo"],
  ["toma", "Tomas"],
  ["riff", "Riffs"],
  ["cancion", "Canciones"],
  ["frase", "Frases"],
] as const;

/** Abre una creación en su modo y cierra el panel. */
export function abrirCreacion(c: Pick<Creacion, "tipo" | "clave">) {
  cerrarPanel();
  const { mode } = tiendaZapada.getState();
  switch (c.tipo) {
    case "toma":
      // la toma se ve en Libre, debajo del mástil
      tiendaPantalla.setState({ foco: false });
      if (mode != "libre") cambiar({ mode: "libre" });
      irAToma(c.clave);
      return;
    case "riff":
      if (mode != "riff") cambiar({ mode: "riff" });
      acciones.elegirRiffGuardado(+c.clave);
      return;
    case "cancion":
      acciones.elegirTema("m" + c.clave);
      return;
    case "frase":
      acciones.abrirFrase(c.clave);
      return;
  }
}

export function PanelCreaciones() {
  const filtro = usePantalla((s) => s.creaciones);
  const conTomas = filtro == "todo" || filtro == "toma";
  const mis = useZapada((s) => s.mis);
  const rfs = useZapada((s) => s.rfs);
  const frs = useZapada((s) => s.frs);
  const tomas = useTomas((s) => s.lista);
  const todas = listaDeCreaciones({ mis, rfs, frs }, tomas);
  const lista =
    filtro == "todo" ? todas : todas.filter((c) => c.tipo == filtro);
  return (
    <>
      <Pestanas
        etiqueta="Qué mostrar"
        compactas
        valor={filtro}
        opciones={FILTROS}
        onCambio={(v) => tiendaPantalla.setState({ creaciones: v })}
      />
      <Cuerpo>
        <Seccion>
          <Nota>
            Todo esto se guarda en este navegador, no en una cuenta. Si borrás
            los datos del navegador se pierde: hacé una copia de vez en cuando.
          </Nota>
          {conTomas && <LugarParaTomas />}
          <div id="creaciones" tabIndex={-1} className="outline-none">
            {lista.length ? (
              <ul aria-label="Lo guardado">
                {lista.map((c) => (
                  <Fila key={c.tipo + c.clave + c.nombre} c={c} />
                ))}
              </ul>
            ) : (
              <Nota className="mt-1">{VACIO[filtro]}</Nota>
            )}
          </div>
          {conTomas && <SinGuardar />}
        </Seccion>
        <Copia />
      </Cuerpo>
    </>
  );
}

/** Avisa si el navegador no tiene lugar y cuántas quedan cerca del tope. */
function LugarParaTomas() {
  const cuantas = useTomas((s) => s.lista.length);
  const sinGuardar = useTomas((s) => s.sinGuardar);
  return (
    <>
      {sinGuardar && (
        <p
          role="alert"
          className="rounded-xl bg-coral/15 px-3 py-2 text-[15px] font-semibold"
        >
          El navegador no tiene más lugar: los últimos cambios se ven, pero se
          pierden si cerrás la página. Borrá alguna toma para que se guarden.
        </p>
      )}
      {cuantas >= MAX_TOMAS - 10 && (
        <Nota>
          {cuantas >= MAX_TOMAS
            ? `Llegaste al tope de ${MAX_TOMAS} tomas: borrá alguna para guardar otra.`
            : `${cuantas} de ${MAX_TOMAS} tomas.`}
        </Nota>
      )}
    </>
  );
}

const VACIO: Record<Filtro, string> = {
  todo: "Todavía no guardaste nada. En Libre, Guardar toma; en Frases, Guardar frase; en Riffs, Guardar riff; y tus acordes, desde Editar canción.",
  toma: "Sin tomas. En Libre, lo que tocás en el mástil o en tu guitarra (con el micrófono), y lo que improvisa la página, se anota solo: si te gusta, Guardar toma.",
  riff: "Sin riffs. En Riffs, cuando aparece uno tuyo, Guardar riff.",
  cancion:
    "Sin canciones propias. Desde Editar canción escribí tus acordes y guardala.",
  frase: "Sin frases. En Frases, si una te gusta, Guardar frase.",
};

const fechaCorta = (t: number) =>
  new Date(t).toLocaleDateString("es-AR", { day: "numeric", month: "short" });

/** "La menor · 66 BPM · 20 dic · de Vuelta a casa", con lo que haya. */
export function detalleDe(
  c: Creacion,
  nombreTono: (k: Creacion["tono"]) => string,
) {
  return [
    c.tono && nombreTono(c.tono),
    c.bpm && `${c.bpm} BPM`,
    c.fecha && fechaCorta(c.fecha),
    // los nombres que propone la app ya dicen la canción
    c.de && c.tipo != "cancion" && !c.nombre.includes(c.de) && `sobre ${c.de}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Fila({ c }: { c: Creacion }) {
  const nn = useZapada((s) => s.nn);
  const detalle = detalleDe(c, (k) => nombreDelTono({ k: k! }, nn));
  const nueva = usePantalla((s) => c.tipo == "toma" && s.recien == c.clave);
  const [nombre, setNombre] = useState<string | null>(null);
  if (nombre != null)
    return (
      <li className="border-b border-line py-2">
        <Renombrar
          c={c}
          nombre={nombre}
          onCambio={setNombre}
          onCerrar={() => {
            setNombre(null);
            focoEnLaLista();
          }}
        />
      </li>
    );
  return (
    <li className="flex min-h-14 items-center gap-2 border-b border-line py-2">
      <div className="min-w-0 flex-1">
        <b className="block truncate" title={c.nombre}>
          {nueva && (
            <span className="mr-1.5 rounded-full bg-moon px-2 text-sm leading-5 font-semibold text-deep">
              Nueva
            </span>
          )}
          {c.nombre}
        </b>
        <span className="block text-sm leading-snug text-soft">
          <span
            className={cn(
              "font-semibold",
              c.tipo == "toma" && "text-moon",
              c.tipo == "frase" && "text-coral",
              c.tipo == "riff" && "text-aqua",
              c.tipo == "cancion" && "text-ink",
            )}
          >
            {NOMBRE_DEL_TIPO[c.tipo]}
          </span>
          {detalle && ` · ${detalle}`}
        </span>
      </div>
      <div className="flex flex-none items-center gap-1.5">
        <Button
          type="button"
          variant="campo"
          size="pildora"
          aria-label={`Abrir ${c.nombre}`}
          onClick={() => abrirCreacion(c)}
        >
          Abrir
        </Button>
        <Menu c={c} onRenombrar={() => setNombre(c.nombre)} />
      </div>
    </li>
  );
}

function Renombrar(p: {
  c: Creacion;
  nombre: string;
  onCambio(n: string): void;
  onCerrar(): void;
}) {
  const caja = useRef<HTMLInputElement>(null);
  useEffect(() => {
    caja.current?.focus();
    caja.current?.select();
  }, []);
  return (
    <form
      className="flex flex-wrap items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (p.nombre.trim() != p.c.nombre) renombrarCreacion(p.c, p.nombre);
        p.onCerrar();
      }}
    >
      <input
        ref={caja}
        type="text"
        aria-label={`Nombre nuevo de ${p.c.nombre}`}
        maxLength={p.c.tipo == "riff" ? 40 : 80}
        className={cn(CAJA, "min-w-40 flex-1")}
        value={p.nombre}
        onChange={(e) => p.onCambio(e.target.value)}
        onKeyDown={(e) => {
          if (e.key == "Escape") {
            // cierra el nombre, no el panel
            e.stopPropagation();
            p.onCerrar();
          }
        }}
      />
      <Button type="submit" variant="coral" size="pildora">
        Guardar
      </Button>
      <Button
        type="button"
        variant="campo"
        size="pildora"
        onClick={() => p.onCerrar()}
      >
        Cancelar
      </Button>
    </form>
  );
}

/** Lo que se puede hacer con una creación, igual para todos los tipos. */
function Menu({ c, onRenombrar }: { c: Creacion; onRenombrar(): void }) {
  // al renombrar o borrar, el foco va a otro lado y no vuelve al botón
  const suelta = useRef(false);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="borde"
          size="pildora-icon"
          className="size-11"
          aria-label={`Más opciones de ${c.nombre}`}
          title="Más opciones"
        >
          <Ellipsis aria-hidden />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-30 min-w-48 rounded-2xl bg-field p-1.5 shadow-[0_10px_40px_#000a] ring-1 ring-line"
          onCloseAutoFocus={(e) => {
            if (suelta.current) e.preventDefault();
            suelta.current = false;
          }}
        >
          <Opcion
            icono={<Pencil aria-hidden />}
            onElegir={() => {
              suelta.current = true;
              onRenombrar();
            }}
          >
            Renombrar
          </Opcion>
          <Opcion
            icono={<Download aria-hidden />}
            onElegir={() =>
              bajar(
                copiaDeUna(
                  tiendaZapada.getState(),
                  tiendaTomas.getState().lista,
                  c,
                ),
                archivoDeUna(c.nombre),
              )
            }
          >
            Bajar archivo
          </Opcion>
          <Opcion
            icono={<Trash2 aria-hidden />}
            onElegir={() => {
              suelta.current = true;
              borrarCreacion(c);
              focoEnLaLista();
            }}
          >
            Borrar
          </Opcion>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const Opcion = (p: {
  icono: ReactNode;
  onElegir(): void;
  children: ReactNode;
}) => (
  <DropdownMenu.Item
    className="flex h-11 cursor-pointer items-center gap-3 rounded-xl px-3 font-semibold outline-none data-highlighted:bg-moon data-highlighted:text-[#132628] [&_svg]:size-5"
    onSelect={p.onElegir}
  >
    {p.icono}
    {p.children}
  </DropdownMenu.Item>
);

/** Baja una copia a un archivo. */
function bajar(c: ArchivoDeCopia, nombre: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(c)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Bajar todo a un archivo y sumarlo de vuelta (acá o en otro navegador). */
function Copia() {
  const archivo = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState("");
  const exportar = () => {
    const nombre = nombreDelArchivo();
    bajar(
      copiaDeSeguridad(tiendaZapada.getState(), tiendaTomas.getState().lista),
      nombre,
    );
    setAviso(`Se bajó ${nombre}. Guardalo donde no se pierda.`);
  };
  const importar = async (f: File | undefined) => {
    if (!f) return;
    const c = leerCopia(await f.text());
    if (archivo.current) archivo.current.value = "";
    if (!c) {
      setAviso("Ese archivo no es una copia de Zapada guiada.");
      return;
    }
    const r = sumarCopia(
      tiendaZapada.getState(),
      tiendaTomas.getState().lista,
      c,
      MAX_TOMAS,
    );
    cambiar({ mis: r.mis, rfs: r.rfs, frs: r.frs });
    tiendaTomas.setState({ lista: r.tomas });
    setAviso(textoDeLoSumado(r.sumadas, r.sinLugar));
  };
  return (
    <Seccion>
      <Subtitulo>Copia de seguridad</Subtitulo>
      <Nota>
        Un archivo con tus tomas, riffs, canciones y frases. Al cargarlo se suma
        a lo que ya tenés: no se pisa ni se repite nada.
      </Nota>
      <div className="mt-1 flex flex-wrap gap-2">
        <Button type="button" variant="campo" size="pildora" onClick={exportar}>
          <Download aria-hidden />
          Bajar copia
        </Button>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => archivo.current?.click()}
        >
          <Upload aria-hidden />
          Cargar copia
        </Button>
        <input
          ref={archivo}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => void importar(e.target.files?.[0])}
        />
      </div>
      <p role="status" className="text-[15px]">
        {aviso}
      </p>
    </Seccion>
  );
}

/** "Se sumaron 2 tomas y 1 riff." */
export function textoDeLoSumado(
  n: Record<TipoDeCreacion, number>,
  sinLugar: number,
) {
  const plural: Record<TipoDeCreacion, [string, string]> = {
    toma: ["toma", "tomas"],
    riff: ["riff", "riffs"],
    cancion: ["canción", "canciones"],
    frase: ["frase", "frases"],
  };
  const partes = (Object.keys(plural) as TipoDeCreacion[])
    .filter((k) => n[k] > 0)
    .map((k) => `${n[k]} ${plural[k][n[k] == 1 ? 0 : 1]}`);
  const lista =
    partes.length > 1
      ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`
      : partes[0];
  const base = lista
    ? `Se ${partes.length == 1 && Object.values(n).reduce((a, b) => a + b) == 1 ? "sumó" : "sumaron"} ${lista}.`
    : "No había nada nuevo: todo ya estaba.";
  return sinLugar
    ? `${base} ${sinLugar} ${sinLugar == 1 ? "toma no entró" : "tomas no entraron"}: llegaste al tope de ${MAX_TOMAS}.`
    : base;
}
