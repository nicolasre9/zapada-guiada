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
import { Tablatura } from "@/components/tablatura/Tablatura";
import { useEscenaMastil } from "@/estado/mastil";
import { useZapada } from "@/estado/zapada";

const sinCambios = () => () => {};
/** Falso en el servidor (y al hidratar), verdadero en el cliente. */
const useEnElCliente = () =>
  useSyncExternalStore(
    sinCambios,
    () => true,
    () => false,
  );

// La sesión (src/motor/sesion) se inicia una sola vez por carga de página,
// aunque React monte el efecto dos veces en desarrollo (Strict Mode).
let iniciada = false;

/*
 * La app: el mástil con la cabecera, el aviso, la barra, el editor de la
 * canción, el mapa del solo, la tablatura y el editor de riffs. Lo que muestran
 * lo publica la sesión en las tiendas (src/estado), y lo que piden se lo piden
 * por las acciones (src/estado/puente).
 *
 * El servidor manda solo las secciones vacías, que ya tienen su alto; el
 * contenido sale del estado guardado en este navegador, así que se dibuja recién
 * en el cliente (y no hay diferencias al hidratar).
 */
export function Zapada() {
  const enElCliente = useEnElCliente();
  useEffect(() => {
    if (iniciada) return;
    iniciada = true;
    void import("@/motor/sesion").then(({ iniciarZapada }) => iniciarZapada());
  }, []);
  return (
    <>
      <section id="sc">
        {enElCliente && (
          <>
            <div id="mastil">
              <MastilDeLaApp />
            </div>
            <Cabecera />
          </>
        )}
      </section>
      {enElCliente && (
        <>
          <Aviso />
          <Barra />
        </>
      )}
      <section className="in" id="ed">
        {enElCliente && (
          <>
            <DatosCancion />
            <CompasPorCompas />
            <ManoDerecha />
            <GuardarCancion />
          </>
        )}
      </section>
      {enElCliente && (
        <>
          <MapaSolo />
          <Tablatura />
        </>
      )}
      <section className="in" id="rf">
        {enElCliente && <EditorRiff />}
      </section>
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
