"use client";

/*
 * La toma abierta, debajo del mástil en Libre. Las guardadas se ven y se
 * manejan en un solo lugar, Mis creaciones: acá está solo la que se abrió.
 */
import { tiendaPantalla, usePantalla } from "@/estado/pantalla";
import { abrirToma, tiendaToma, useToma } from "@/estado/toma";
import { useTomas } from "@/estado/tomas";
import { useZapada } from "@/estado/zapada";

import { VistaToma } from "./VistaToma";

/** Lleva la vista y el foco a la toma que se ve. */
export function mirarToma() {
  const e = document.getElementById("toma");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  e?.focus({ preventScroll: true });
  e?.scrollIntoView({ block: "start", behavior: quieto ? "auto" : "smooth" });
}

/** Abre una toma y va a ella (ya en Libre). */
export function irAToma(id: string) {
  tiendaPantalla.setState({ foco: false });
  if (tiendaToma.getState().abierta != id) abrirToma(id);
  // después de que React la muestre
  setTimeout(mirarToma, 60);
}

export function TomaAbierta() {
  const abierta = useToma((s) => s.abierta);
  // si se borró, no se muestra
  const toma = useTomas((s) => s.lista.find((t) => t.id == abierta));
  const libre = useZapada((s) => s.mode == "libre");
  const foco = usePantalla((s) => s.foco);
  if (!toma) return null;
  return (
    <section className="in pt-3 pb-8.5" id="tm" hidden={!libre || foco}>
      <VistaToma toma={toma} />
    </section>
  );
}
