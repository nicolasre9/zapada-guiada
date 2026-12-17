"use client";

import { createPortal } from "react-dom";

import { Aviso, Barra } from "@/components/app/Barra";
import { Cabecera } from "@/components/app/Cabecera";

import { useLugar } from "./lugar";

/*
 * La cabecera, el aviso y la barra de abajo, de React, en los lugares que les
 * deja el marcado de la app original. Lo que muestran lo publica la app
 * original (src/estado/pantalla), que sigue llevando la banda y el reloj.
 */
export function PantallaEnLaApp() {
  const cabecera = useLugar("cabecera");
  const aviso = useLugar("aviso");
  const barra = useLugar("barra");
  return (
    <>
      {cabecera && createPortal(<Cabecera />, cabecera)}
      {aviso && createPortal(<Aviso />, aviso)}
      {barra && createPortal(<Barra />, barra)}
    </>
  );
}
