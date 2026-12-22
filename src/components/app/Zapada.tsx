"use client";

import { useEffect, useSyncExternalStore } from "react";

import { conFila, Muelle } from "@/components/app/Muelle";
import { Bienvenida, useTarjeta } from "@/components/app/Bienvenida";
import { Cabecera } from "@/components/app/Cabecera";
import { Atajos } from "@/components/app/Atajos";
import { SinSonido } from "@/components/app/SobreElMastil";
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
 * El alto de la escena. En Libre, Frases y Solo (y en concentración), el
 * mismo: todo lo que deja libre el bloque de abajo (`--muelle` la mide
 * Muelle.tsx, que tiene siempre el mismo alto), así las cuerdas no cambian de
 * lugar al empezar ni al pasar de un modo a otro. En el editor de la canción,
 * una franja, y en Riffs, un mástil bajo con las notas del riff (lo justo para
 * que la tablatura y sus controles sigan a mano).
 */
const ALTO_PARA_TOCAR =
  "h-[clamp(300px,calc(100svh_-_var(--muelle,340px)),860px)] max-[620px]:h-[clamp(300px,calc(100svh_-_var(--muelle,330px)),860px)]";
const ALTO_FRANJA = "h-[176px] max-[620px]:h-[196px]";
const ALTO_RIFF =
  "h-[clamp(236px,calc(100svh_-_470px),320px)] max-[620px]:h-[260px]";

/** El alto de la escena según el modo (antes de cargar, el de tocar). */
function altoDeLaEscena(listo: boolean, modo: Modo, foco: boolean) {
  if (!listo || foco || conFila(modo)) return ALTO_PARA_TOCAR;
  return modo == "riff" ? ALTO_RIFF : ALTO_FRANJA;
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
          // isolate: las capas de adentro (notas, cabecera, avisos) no se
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
            <SinSonido />
          </>
        )}
      </section>
      {listo && <Muelle />}
      {/* en Riffs el mástil es bajo: la tarjeta va debajo, no encima */}
      {listo && modo == "riff" && !foco && (
        <div className="in">
          <TarjetaDeRiffs />
        </div>
      )}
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

function TarjetaDeRiffs() {
  return useTarjeta() ? (
    <div className="max-w-[420px] py-3">
      <Bienvenida fina={false} />
    </div>
  ) : null;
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
