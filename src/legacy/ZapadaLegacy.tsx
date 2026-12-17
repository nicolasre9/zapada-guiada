"use client";

import { useEffect } from "react";

// La app original toma el DOM entero: se inicia una sola vez por carga de página,
// aunque React monte el efecto dos veces en desarrollo (Strict Mode).
let iniciada = false;

export function ZapadaLegacy() {
  useEffect(() => {
    if (iniciada) return;
    iniciada = true;
    void import("@/motor/sesion").then(({ iniciarZapada }) => iniciarZapada());
  }, []);
  return null;
}
