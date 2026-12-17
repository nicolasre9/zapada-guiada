"use client";

import { createPortal } from "react-dom";

import { Aviso, Barra } from "@/components/app/Barra";
import { Cabecera } from "@/components/app/Cabecera";
import { MapaSolo } from "@/components/solo/MapaSolo";
import { Tablatura } from "@/components/tablatura/Tablatura";

import { useLugar } from "./lugar";

/*
 * La cabecera, el aviso, la barra de abajo, el mapa del solo y la tablatura, de React, en los lugares que les
 * deja el marcado de la app original. Lo que muestran lo publica la app
 * original (src/estado/pantalla), que sigue llevando la banda y el reloj.
 */
export function PantallaEnLaApp() {
  const cabecera = useLugar("cabecera");
  const aviso = useLugar("aviso");
  const barra = useLugar("barra");
  const tablatura = useLugar("tablatura");
  const solo = useLugar("mapa-solo");
  return (
    <>
      {cabecera && createPortal(<Cabecera />, cabecera)}
      {aviso && createPortal(<Aviso />, aviso)}
      {barra && createPortal(<Barra />, barra)}
      {solo && createPortal(<MapaSolo />, solo)}
      {tablatura && createPortal(<Tablatura />, tablatura)}
    </>
  );
}
