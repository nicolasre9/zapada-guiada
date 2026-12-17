"use client";

/*
 * Arriba de todo, sobre el cielo del mástil: la canción, el acorde que suena
 * y el que sigue, los modos y los cuatro compases a la vista. Usa los ids y
 * clases de la app original para verse igual.
 */
import { Segmentado } from "@/components/ajustes/controles";
import { acciones } from "@/estado/puente";
import { usePantalla } from "@/estado/pantalla";
import { cambiar, useZapada } from "@/estado/zapada";

const MODOS = [
  ["libre", "Libre"],
  ["preg", "Frases"],
  ["solo", "Solo"],
  ["riff", "Riffs"],
  ["base", "Canción"],
] as const;

export function Cabecera() {
  const cancion = usePantalla((s) => s.cancion);
  const acorde = usePantalla((s) => s.acorde);
  const despues = usePantalla((s) => s.despues);
  const posicion = usePantalla((s) => s.posicion);
  const modo = useZapada((s) => s.mode);
  return (
    <div className="in" id="hd">
      <div id="hl">
        <h1>
          <button
            type="button"
            id="sn"
            title="Cambiar de canción"
            onClick={() => acciones.cambiarCancion()}
          >
            {cancion}
          </button>
        </h1>
        <span id="cn">{acorde}</span>
        <span id="cx">{despues && "después, " + despues}</span>
      </div>
      <div id="hr">
        <Segmentado
          id="mode"
          etiqueta="Modo"
          valor={modo}
          opciones={MODOS}
          onCambio={(mode) => cambiar({ mode })}
        />
        <Compases />
        <span id="pos">{posicion}</span>
      </div>
    </div>
  );
}

/** Los compases a la vista; la barrita de cada uno avanza con la banda. */
function Compases() {
  const compases = usePantalla((s) => s.compases);
  const actual = usePantalla((s) => s.actual);
  const siguientes = usePantalla((s) => s.siguientes);
  const progreso = usePantalla((s) => s.progreso);
  return (
    <div
      id="bars"
      role="group"
      aria-label="Compases: tocá un acorde para escucharlo"
    >
      {compases.map((n, b) => (
        <button
          key={b}
          type="button"
          className={b == actual ? "now" : undefined}
          onClick={() => acciones.tocarCompas(b)}
        >
          <u>
            <b style={{ width: `${avance(progreso, b) * 100}%` }} />
          </u>
          {n}
        </button>
      ))}
      {siguientes && (
        <button
          type="button"
          data-p="1"
          aria-label={siguientes}
          onClick={() => acciones.verSiguientes()}
        >
          ›
        </button>
      )}
    </div>
  );
}

/** Cuánto del compás b ya sonó (0 a 1), con el progreso en semicorcheas. */
export const avance = (progreso: number, b: number) =>
  progreso < 0 ? 0 : Math.min(1, Math.max(0, (progreso - b * 16) / 16));
