"use client";

/*
 * Mis creaciones: todo lo guardado en este navegador (tomas, riffs,
 * canciones propias y frases favoritas) en una sola lista, para encontrarlo
 * sin acordarse en qué modo se hizo. Cada cosa se abre en su modo. Abajo,
 * la copia de seguridad: bajarla a un archivo y sumarla de vuelta.
 */
import { Download, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { nombreDelTono } from "@/components/ajustes/textos";
import {
  Cuerpo,
  Nota,
  Pestanas,
  Seccion,
  Subtitulo,
} from "@/components/ajustes/controles";
import { irATomas } from "@/components/toma/ListaTomas";
import { Button } from "@/components/ui/button";
import {
  copiaDeSeguridad,
  leerCopia,
  listaDeCreaciones,
  NOMBRE_DEL_TIPO,
  nombreDelArchivo,
  sumarCopia,
  type Creacion,
  type TipoDeCreacion,
} from "@/estado/creaciones";
import { cerrarPanel, tiendaPantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { MAX_TOMAS, tiendaTomas, useTomas } from "@/estado/tomas";
import { cambiar, tiendaZapada, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

const FILTROS = [
  ["todo", "Todo"],
  ["toma", "Tomas"],
  ["riff", "Riffs"],
  ["cancion", "Canciones"],
  ["frase", "Frases"],
] as const;

type Filtro = (typeof FILTROS)[number][0];

/** Abre una creación en su modo y cierra el panel. */
export function abrirCreacion(c: Pick<Creacion, "tipo" | "clave">) {
  cerrarPanel();
  const { mode } = tiendaZapada.getState();
  switch (c.tipo) {
    case "toma":
      // las tomas viven en Libre, debajo del mástil
      tiendaPantalla.setState({ foco: false });
      if (mode != "libre") cambiar({ mode: "libre" });
      // después de que React muestre la lista
      setTimeout(() => irATomas(c.clave), 60);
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
  const [filtro, setFiltro] = useState<Filtro>("todo");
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
        onCambio={(v) => setFiltro(v as Filtro)}
      />
      <Cuerpo>
        <Seccion>
          <Nota>
            Todo esto se guarda en este navegador, no en una cuenta. Si borrás
            los datos del navegador se pierde: hacé una copia de vez en cuando.
          </Nota>
          {lista.length ? (
            <ul id="creaciones">
              {lista.map((c) => (
                <Fila key={c.tipo + c.clave} c={c} />
              ))}
            </ul>
          ) : (
            <Nota className="mt-1">{VACIO[filtro]}</Nota>
          )}
        </Seccion>
        <Copia />
      </Cuerpo>
    </>
  );
}

const VACIO: Record<Filtro, string> = {
  todo: "Todavía no guardaste nada. En Libre, Guardar toma; en Frases, Guardar frase; en Riffs, Guardar riff; y tus acordes, desde Editar canción.",
  toma: "Sin tomas. En Libre, lo que tocás se anota solo: si te gusta, Guardar toma.",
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
  return (
    <li className="flex min-h-14 items-center gap-2 border-b border-line py-2">
      <div className="min-w-0 flex-1">
        <b className="block truncate">{c.nombre}</b>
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
        {c.tipo == "frase" && <BorrarFrase id={c.clave} nombre={c.nombre} />}
        <Button
          type="button"
          variant="campo"
          size="pildora"
          aria-label={`Abrir ${c.nombre}`}
          onClick={() => abrirCreacion(c)}
        >
          Abrir
        </Button>
      </div>
    </li>
  );
}

/** Las frases solo se ven acá: se borran acá, preguntando antes. */
function BorrarFrase({ id, nombre }: { id: string; nombre: string }) {
  const [seguro, setSeguro] = useState(false);
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (seguro) no.current?.focus();
  }, [seguro]);
  if (!seguro)
    return (
      <Button
        type="button"
        variant="borde"
        size="pildora-icon"
        className="size-11"
        aria-label={`Borrar ${nombre}`}
        title="Borrar"
        onClick={() => setSeguro(true)}
      >
        <Trash2 aria-hidden />
      </Button>
    );
  return (
    <span
      className="flex items-center gap-1.5"
      role="group"
      aria-label={`¿Borrar ${nombre}?`}
    >
      <span className="text-sm">¿Borrar?</span>
      <Button
        type="button"
        variant="coral"
        size="pildora"
        onClick={() =>
          cambiar({
            frs: tiendaZapada.getState().frs.filter((f) => f.id != id),
          })
        }
      >
        Sí
      </Button>
      <Button
        ref={no}
        type="button"
        variant="campo"
        size="pildora"
        onClick={() => setSeguro(false)}
      >
        No
      </Button>
    </span>
  );
}

/** Bajar todo a un archivo y sumarlo de vuelta (acá o en otro navegador). */
function Copia() {
  const archivo = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState("");
  const exportar = () => {
    const c = copiaDeSeguridad(
      tiendaZapada.getState(),
      tiendaTomas.getState().lista,
    );
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(c)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreDelArchivo();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setAviso(`Se bajó ${a.download}. Guardalo donde no se pierda.`);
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
