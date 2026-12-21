"use client";

import { useEffect, useSyncExternalStore } from "react";

import { conFila, Muelle } from "@/components/app/Muelle";
import { Cabecera } from "@/components/app/Cabecera";
import { Atajos } from "@/components/app/Atajos";
import { Cuenta } from "@/components/app/SobreElMastil";
import { DatosCancion } from "@/components/cancion/DatosCancion";
import {
  CompasPorCompas,
  ManoDerecha,
} from "@/components/cancion/EditorCompases";
import { Mastil } from "@/components/mastil/Mastil";
import { EditorRiff } from "@/components/riff/EditorRiff";
import { MapaSolo } from "@/components/solo/MapaSolo";
import { Tablatura } from "@/components/tablatura/Tablatura";
import { ListaTomas } from "@/components/toma/ListaTomas";
import { useEscenaMastil } from "@/estado/mastil";
import { usePantalla } from "@/estado/pantalla";
import { useZapada, type Modo } from "@/estado/zapada";
import { cn } from "@/lib/utils";

// La sesión (src/motor/sesion) se inicia una sola vez por carga de página,
// aunque React monte el efecto dos veces en desarrollo (Strict Mode).
let iniciada = false;
/** Si la sesión ya arrancó (y cargó lo guardado en este navegador). */
let lista = false;
const oyentes = new Set<() => void>();
const useLista = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => lista,
    () => false,
  );

/*
 * La app: el mástil con la cabecera, el bloque fijo de abajo, el editor de la
 * canción, el mapa del solo, la tablatura y el editor de riffs. Lo que muestran
 * lo publica la sesión en las tiendas (src/estado), y lo que piden se lo piden
 * por las acciones (src/estado/puente).
 *
 * El servidor manda solo las secciones vacías, que ya tienen su alto; el
 * contenido sale del estado guardado en este navegador, así que se dibuja recién
 * cuando la sesión lo cargó: no hay diferencias al hidratar ni se ven un
 * instante los valores por defecto (otro modo, otra canción).
 */
/**
 * El alto de la escena: donde se toca sobre el mástil, todo lo que deja libre
 * el bloque de abajo (`--muelle` la mide Muelle.tsx), menos una franja para
 * que asome lo que sigue en la página; en el editor de la canción, una
 * franja, y en Riffs, un mástil bajo con las notas del riff (lo justo para que
 * la tablatura y sus controles sigan a mano).
 */
const ALTO_PARA_TOCAR =
  "h-[clamp(300px,calc(100svh_-_var(--muelle,290px)_-_60px),860px)] max-[620px]:h-[clamp(300px,calc(100svh_-_var(--muelle,340px)),860px)]";
const ALTO_FRANJA = "h-[176px] max-[620px]:h-[196px]";
const ALTO_RIFF =
  "h-[clamp(236px,calc(100svh_-_470px),320px)] max-[620px]:h-[260px]";
/**
 * En Libre la escena llena todo lo libre: a las tomas se llega con su botón
 * (Muelle.tsx), así que no hace falta que asomen cortadas.
 */
const ALTO_LIBRE =
  "h-[clamp(300px,calc(100svh_-_var(--muelle,290px)),860px)] max-[620px]:h-[clamp(300px,calc(100svh_-_var(--muelle,340px)),860px)]";

/** El alto de la escena según el modo (antes de cargar, el de tocar). */
function altoDeLaEscena(listo: boolean, modo: Modo, foco: boolean) {
  if (!listo) return ALTO_PARA_TOCAR;
  // en concentración no hay nada abajo que tenga que asomar
  if (modo == "libre" || foco) return ALTO_LIBRE;
  if (modo == "riff") return ALTO_RIFF;
  return conFila(modo) ? ALTO_PARA_TOCAR : ALTO_FRANJA;
}

export function Zapada() {
  const listo = useLista();
  const modo = useZapada((s) => s.mode);
  const foco = usePantalla((s) => s.foco);
  useEffect(() => {
    if (iniciada) return;
    iniciada = true;
    void import("@/motor/sesion").then(({ iniciarZapada }) => {
      iniciarZapada();
      lista = true;
      for (const f of oyentes) f();
    });
  }, []);
  return (
    <>
      <section
        id="sc"
        className={cn(
          // isolate: las capas de adentro (notas, cabecera, cuenta) no se
          // mezclan con los paneles ni con el bloque de abajo
          "relative isolate overflow-hidden bg-[#132628]",
          altoDeLaEscena(listo, modo, foco),
        )}
      >
        {listo && (
          <>
            {/* el mástil llena la escena (la grilla estira a su único hijo) */}
            <div id="mastil" className="absolute inset-0 grid">
              <MastilDeLaApp />
            </div>
            <Cabecera />
            <Cuenta />
          </>
        )}
      </section>
      {listo && <Muelle />}
      <section className="in pt-2 pb-8.5" id="ed" hidden={modo != "base"}>
        {listo && (
          <>
            <DatosCancion />
            <CompasPorCompas />
            <ManoDerecha />
          </>
        )}
      </section>
      {listo && !foco && (
        <>
          {modo == "solo" && <MapaSolo />}
          {modo != "base" && <Tablatura />}
        </>
      )}
      {listo && <Atajos />}
      <section className="in pt-1.5 pb-8.5" id="rf" hidden={modo != "riff"}>
        {listo && <EditorRiff />}
      </section>
      <section
        className="in pt-3 pb-8.5"
        id="tm"
        hidden={modo != "libre" || foco}
      >
        {listo && <ListaTomas />}
      </section>
      {/* el aire que tapa el bloque de abajo */}
      <div aria-hidden className="h-(--muelle)" />
    </>
  );
}

/** El mástil: lo que muestra lo calcula la sesión; los ajustes, de la tienda. */
function MastilDeLaApp() {
  const escena = useEscenaMastil((s) => s);
  const variante = useZapada((s) => s.mv);
  const efectos = useZapada((s) => s.fx);
  const enlaces = useZapada((s) => s.enl);
  const zurdo = useZapada((s) => s.left);
  const luces = useZapada((s) => s.luces);
  const letras = useZapada((s) => s.nn == "c");
  // la 1ª cuerda va debajo de la cabecera (en el celular, la empuja abajo)
  const techo = usePantalla((s) => s.cabecera);
  return (
    <Mastil
      className="mastil-app"
      notas={escena.notas}
      primerTraste={escena.primerTraste}
      ultimoTraste={escena.ultimoTraste}
      toques={escena.toques}
      sugeridas={escena.sugeridas}
      zona={escena.zona}
      soloAgua={escena.soloAgua}
      variante={variante}
      efectos={efectos}
      enlaces={enlaces}
      zurdo={zurdo}
      luces={luces}
      letras={letras}
      techo={techo}
      resalta={escena.resalta}
      onTocar={(n) => escena.alTocar(n.i)}
    />
  );
}
