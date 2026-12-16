"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { Mastil } from "@/components/mastil/Mastil";
import { useEscenaMastil } from "@/estado/mastil";
import { useZapada } from "@/estado/zapada";

const sinCambios = () => () => {};

/*
 * El mástil de React dentro de la app original: se monta en el lugar que le
 * deja el marcado (#mastil). Lo que muestra lo calcula la app original y lo
 * publica en el store del mástil; los ajustes salen del store de la app.
 */
export function MastilEnLaApp() {
  // el lugar existe recién en el cliente, cuando ya está el marcado
  const lugar = useSyncExternalStore(
    sinCambios,
    () => document.getElementById("mastil"),
    () => null,
  );

  const escena = useEscenaMastil((s) => s);
  const variante = useZapada((s) => s.mv);
  const efectos = useZapada((s) => s.fx);
  const enlaces = useZapada((s) => s.enl);
  const zurdo = useZapada((s) => s.left);
  const luces = useZapada((s) => s.luces);

  if (!lugar) return null;
  return createPortal(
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
    />,
    lugar,
  );
}
