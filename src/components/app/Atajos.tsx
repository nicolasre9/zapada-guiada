"use client";

/*
 * Escucha los atajos de teclado de la app (ver teclas.ts) y hace lo mismo que
 * el botón de cada uno, si ese botón se ve en el modo actual.
 */
import { useEffect } from "react";

import { conFila } from "@/components/app/Muelle";
import { TEMPO_MAX, TEMPO_MIN } from "@/components/app/AMano";
import { alternarAyuda } from "@/components/ayuda/abrir";
import { tiendaPantalla, usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, tiendaZapada, useZapada } from "@/estado/zapada";

import { atajoDe, SIN_ATAJOS, type Atajo } from "./teclas";

/** Hace lo que pide el atajo; devuelve si se usó (para no dejarlo seguir). */
function hacer(a: Atajo, repetida: boolean): boolean {
  const P = tiendaPantalla.getState();
  const Z = tiendaZapada.getState();
  // dejando apretado − o +, el tempo sigue cambiando; lo demás, una vez
  if (repetida && a != "lento" && a != "rapido") return false;
  switch (a) {
    case "otra":
      if (!P.otra.visible) return false;
      acciones.otra();
      return true;
    case "ejemplo":
      if (!P.demo.visible) return false;
      acciones.demo();
      return true;
    case "repetir":
      if (!P.repetir.visible) return false;
      acciones.repetir();
      return true;
    case "lento":
    case "rapido": {
      const bpm = Z.bpm + (a == "lento" ? -1 : 1);
      if (bpm < TEMPO_MIN || bpm > TEMPO_MAX) return true;
      cambiar({ bpm });
      return true;
    }
    case "metronomo":
      if (Z.mode != "libre") return false;
      cambiar({ clic: !Z.clic });
      return true;
    case "guardar":
      if (Z.mode != "libre") return false;
      acciones.guardarRegistro();
      return true;
    case "tablatura":
      if (!conFila(Z.mode)) return false;
      cambiar({ flo: !Z.flo });
      return true;
    case "concentracion":
      if (!conFila(Z.mode)) return false;
      tiendaPantalla.setState({ foco: !P.foco });
      return true;
    case "ayuda":
      alternarAyuda();
      return true;
    case "salir":
      if (!P.foco) return false;
      tiendaPantalla.setState({ foco: false });
      return true;
  }
}

export function Atajos() {
  const modo = useZapada((s) => s.mode);
  const foco = usePantalla((s) => s.foco);

  // la concentración es para tocar: en el editor de la canción y en Riffs,
  // no hay
  useEffect(() => {
    if (foco && !conFila(modo)) tiendaPantalla.setState({ foco: false });
  }, [foco, modo]);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const a = atajoDe(e);
      if (!a) return;
      // con un panel abierto, sus teclas son suyas (Escape lo cierra)
      if (tiendaPantalla.getState().panel) return;
      const en = e.target as Element | null;
      if (en?.matches?.(SIN_ATAJOS)) return;
      if (hacer(a, e.repeat)) e.preventDefault();
    };
    addEventListener("keydown", alTeclear);
    return () => removeEventListener("keydown", alTeclear);
  }, []);

  return null;
}
