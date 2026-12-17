"use client";

import { createPortal } from "react-dom";

import { Aviso, Barra } from "@/components/app/Barra";
import { Cabecera } from "@/components/app/Cabecera";
import {
  CompasPorCompas,
  ManoDerecha,
} from "@/components/cancion/EditorCompases";
import {
  DatosCancion,
  GuardarCancion,
} from "@/components/cancion/DatosCancion";
import { EditorRiff } from "@/components/riff/EditorRiff";
import { MapaSolo } from "@/components/solo/MapaSolo";
import { Tablatura } from "@/components/tablatura/Tablatura";

import { useLugar } from "./lugar";

/*
 * La cabecera, el aviso, la barra de abajo, el mapa del solo, la tablatura, el editor de riffs y el editor de canción, de React, en los lugares que les
 * deja el marcado de la app original. Lo que muestran lo publica la app
 * original (src/estado/pantalla), que sigue llevando la banda y el reloj.
 */
export function PantallaEnLaApp() {
  const cabecera = useLugar("cabecera");
  const aviso = useLugar("aviso");
  const barra = useLugar("barra");
  const tablatura = useLugar("tablatura");
  const solo = useLugar("mapa-solo");
  const riff = useLugar("rf");
  const datos = useLugar("cancion-datos");
  const compases = useLugar("cancion-compases");
  const mano = useLugar("cancion-mano");
  const guardar = useLugar("cancion-guardar");
  return (
    <>
      {cabecera && createPortal(<Cabecera />, cabecera)}
      {aviso && createPortal(<Aviso />, aviso)}
      {barra && createPortal(<Barra />, barra)}
      {solo && createPortal(<MapaSolo />, solo)}
      {tablatura && createPortal(<Tablatura />, tablatura)}
      {riff && createPortal(<EditorRiff />, riff)}
      {datos && createPortal(<DatosCancion />, datos)}
      {compases && createPortal(<CompasPorCompas />, compases)}
      {mano && createPortal(<ManoDerecha />, mano)}
      {guardar && createPortal(<GuardarCancion />, guardar)}
    </>
  );
}
