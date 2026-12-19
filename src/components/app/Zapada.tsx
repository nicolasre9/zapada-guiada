"use client";

import { useEffect, useSyncExternalStore } from "react";

import { Aviso, Barra } from "@/components/app/Barra";
import { Cabecera } from "@/components/app/Cabecera";
import {
  DatosCancion,
  GuardarCancion,
} from "@/components/cancion/DatosCancion";
import {
  CompasPorCompas,
  ManoDerecha,
} from "@/components/cancion/EditorCompases";
import { Mastil } from "@/components/mastil/Mastil";
import { EditorRiff } from "@/components/riff/EditorRiff";
import { MapaSolo } from "@/components/solo/MapaSolo";
import { TabFlotante } from "@/components/flotante/TabFlotante";
import { Tablatura } from "@/components/tablatura/Tablatura";
import { ListaTomas } from "@/components/toma/ListaTomas";
import { useEscenaMastil } from "@/estado/mastil";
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
 * La app: el mástil con la cabecera, el aviso, la barra, el editor de la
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
 * El alto de la escena en cada modo: grande donde se toca sobre el mástil,
 * casi la pantalla entera en Libre y una franja en Canción y Riffs. Mientras
 * carga, uno intermedio.
 */
const ALTO_DE_LA_ESCENA: Record<Modo, string> = {
  libre:
    "h-[clamp(480px,calc(100vh_-_168px),780px)] max-[940px]:h-[clamp(480px,calc(100vh_-_222px),780px)] max-[700px]:h-[clamp(440px,calc(100vh_-_236px),640px)]",
  preg: "h-[clamp(480px,66vh,640px)] max-[620px]:h-[575px]",
  solo: "h-[clamp(480px,66vh,640px)] max-[620px]:h-[575px]",
  base: "h-[176px] max-[620px]:h-[196px]",
  riff: "h-[176px] max-[620px]:h-[196px]",
};

/**
 * Con la tablatura flotante, lo que ella tapa abajo se le saca a la escena:
 * así el mástil y los botones siguen a la vista.
 */
const ALTO_CON_FLOTANTE =
  "h-[clamp(340px,calc(100vh_-_378px),700px)] max-[940px]:h-[clamp(340px,calc(100vh_-_430px),700px)] max-[620px]:h-[clamp(400px,calc(100vh_-_390px),575px)]";

export function Zapada() {
  const listo = useLista();
  const modo = useZapada((s) => s.mode);
  const flotante = useZapada((s) => s.flo) && modo != "base" && modo != "riff";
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
          "relative overflow-hidden bg-[#132628]",
          !listo
            ? "h-[clamp(480px,66vh,640px)]"
            : flotante
              ? ALTO_CON_FLOTANTE
              : ALTO_DE_LA_ESCENA[modo],
        )}
      >
        {listo && (
          <>
            {/* el mástil llena la escena (la grilla estira a su único hijo) */}
            <div id="mastil" className="absolute inset-0 grid">
              <MastilDeLaApp />
            </div>
            <Cabecera />
          </>
        )}
      </section>
      {listo && (
        <>
          <Aviso />
          <Barra />
        </>
      )}
      <section className="in pt-2 pb-8.5" id="ed" hidden={modo != "base"}>
        {listo && (
          <>
            <DatosCancion />
            <CompasPorCompas />
            <ManoDerecha />
            <GuardarCancion />
          </>
        )}
      </section>
      {listo && (
        <>
          {modo == "solo" && <MapaSolo />}
          {modo != "base" && <Tablatura />}
        </>
      )}
      <section className="in pt-1.5 pb-8.5" id="rf" hidden={modo != "riff"}>
        {listo && <EditorRiff />}
      </section>
      <section className="in pt-3 pb-8.5" id="tm" hidden={modo != "libre"}>
        {listo && <ListaTomas />}
      </section>
      {listo && flotante && <TabFlotante />}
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
      onTocar={(n) => escena.alTocar(n.i)}
    />
  );
}
