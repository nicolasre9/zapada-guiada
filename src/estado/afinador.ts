/*
 * El afinador: reconoce qué cuerda suena, cuánto se aleja de su nota y cuáles
 * ya quedaron afinadas. La sesión le pasa lo que oye el micrófono
 * (frecuencia y claridad); el panel de React muestra lo que queda acá.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import { nombresSueltos } from "@/core";
import { hz, midiDeHz } from "@/audio";

import { tiendaMicrofono } from "./microfono";
import { tiendaZapada } from "./zapada";

/** Afinaciones: nombre y alturas MIDI de la 1ª a la 6ª cuerda. */
export const AFINACIONES = {
  est: ["Estándar", [64, 59, 55, 50, 45, 40]],
  drop: ["Drop {Re}", [64, 59, 55, 50, 45, 38]],
  medio: ["Medio tono abajo", [63, 58, 54, 49, 44, 39]],
} as const satisfies Record<string, readonly [string, readonly number[]]>;

export type Afinacion = keyof typeof AFINACIONES;

export const esAfinacion = (v: string): v is Afinacion => v in AFINACIONES;

export interface EstadoAfinador {
  /** La nota que se está afinando ("–" si ninguna). */
  nota: string;
  /** Qué cuerda es (1 a 6), o null. */
  cuerda: number | null;
  mensaje: string;
  /** Cents y hercios, o la frecuencia de la referencia. */
  detalle: string;
  /** Giro de la aguja, en grados. */
  aguja: number;
  afinada: boolean;
  /** Cuerdas ya afinadas (0 es la 1ª). */
  listas: number[];
  /** La cuerda elegida a mano, o null si la reconoce sola. */
  fija: number | null;
  /** Por qué no se puede escuchar, si el micrófono falló. */
  sinMicrofono: string | null;
}

/** Los nombres de las notas, en el sistema elegido (Do Re Mi o C D E). */
const nom = () => nombresSueltos(tiendaZapada.getState().nn);

export const tiendaAfinador = createStore<EstadoAfinador>()(() => ({
  nota: "–",
  cuerda: null,
  mensaje: "Tocá una cuerda al aire",
  detalle: "",
  aguja: 0,
  afinada: false,
  listas: [],
  fija: null,
  sinMicrofono: null,
}));

export const useAfinador = <T>(elegir: (s: EstadoAfinador) => T) =>
  useStore(tiendaAfinador, elegir);

/** Alturas de la afinación elegida en los ajustes. */
export const alturas = (): readonly number[] => {
  const a = tiendaZapada.getState().afin;
  return AFINACIONES[esAfinacion(a) ? a : "est"][1];
};

const puede = () => tiendaMicrofono.getState().puede;
const poner = (p: Partial<EstadoAfinador>) => tiendaAfinador.setState(p);

// Lo que recuerda entre una medición y la siguiente (en segundos).
let historia: number[] = [];
let desdeAfinada = 0;
let referencia = -9;
let ultimaVista = 0;
let aguja = 0;
const listas = new Set<number>();
const publicarListas = () => poner({ listas: [...listas].sort() });

/** Vuelve a cero: sin nota, la aguja al centro. */
export function enCero(mensaje = "Tocá una cuerda al aire") {
  aguja = 0;
  poner({
    nota: "–",
    cuerda: null,
    mensaje,
    detalle: "",
    aguja: 0,
    afinada: false,
  });
}

/** Al abrir el panel. */
export function abrir() {
  historia = [];
  ultimaVista = 0;
  poner({ sinMicrofono: null });
  enCero(puede() ? "Pidiendo permiso…" : "Tocá una cuerda para escucharla");
}

/** El micrófono ya escucha. */
export function escuchando() {
  if (!ultimaVista) enCero();
}

/** No se pudo abrir el micrófono: se afina de oído. */
export function sinMicrofono(motivo: string) {
  enCero("De oído");
  poner({ sinMicrofono: motivo });
}

/** Cambió la afinación en los ajustes. */
export function cambioDeAfinacion(oyendo: boolean) {
  listas.clear();
  historia = [];
  poner({ fija: null });
  publicarListas();
  if (puede() && oyendo) enCero();
}

/**
 * Se tocó el botón de una cuerda: devuelve la altura para que suene la
 * referencia, o null si se soltó la cuerda elegida.
 */
export function elegirCuerda(i: number, t: number): number | null {
  const { fija } = tiendaAfinador.getState();
  if (puede() && fija === i) {
    poner({ fija: null });
    return null;
  }
  const m = alturas()[i];
  referencia = t;
  historia = [];
  poner({ fija: i });
  if (puede()) enCero("Sonando la referencia…");
  else
    poner({
      nota: nom()[m % 12],
      cuerda: i + 1,
      mensaje: "Igualá esta altura",
      detalle: hz(m).toFixed(1) + " Hz",
    });
  return m;
}

/**
 * Lo que oye el micrófono en el instante t: frecuencia f (Hz) y claridad c
 * (0 a 1).
 */
export function oir({ f, c }: { f: number; c: number }, t: number) {
  if (t - referencia < 2.6) return; // todavía suena la referencia
  if (!f || c < 0.88) {
    if (t - ultimaVista > 2.2 && ultimaVista) {
      ultimaVista = 0;
      enCero();
    }
    if (t - ultimaVista > 0.25) historia = [];
    return;
  }
  historia.push(midiDeHz(f));
  if (historia.length > 9) historia.shift();
  if (historia.length < 4) return;
  const p = [...historia].sort((a, b) => a - b)[historia.length >> 1];
  const A = alturas();
  const { fija } = tiendaAfinador.getState();
  const i =
    fija ??
    A.reduce((b, m, k) => (Math.abs(m - p) < Math.abs(A[b] - p) ? k : b), 0);
  const d = (p - A[i]) * 100;
  const a = Math.abs(d);
  const ok = a < 4;
  ultimaVista = t;
  const g = Math.min(52, Math.max(-52, d));
  aguja = Math.abs(g - aguja) > 25 ? g : aguja + (g - aguja) * 0.5;
  poner({
    nota: nom()[A[i] % 12],
    cuerda: i + 1,
    mensaje: ok
      ? "Afinada"
      : a > 120
        ? `Suena ${nom()[((Math.round(p) % 12) + 12) % 12]}: está ${d < 0 ? "muy baja" : "muy alta"}`
        : d < 0
          ? "Está baja: apretá la clavija"
          : "Está alta: aflojá la clavija",
    detalle: `${d > 0 ? "+" : ""}${Math.round(d)} cents, ${f.toFixed(1)} Hz`,
    aguja: (aguja / 50) * 60.2,
    afinada: ok,
  });
  if (ok) {
    if (!desdeAfinada) desdeAfinada = t;
    if (t - desdeAfinada > 0.7 && !listas.has(i)) {
      listas.add(i);
      publicarListas();
      if (listas.size > 5) poner({ mensaje: "Las seis cuerdas están listas" });
    }
  } else {
    desdeAfinada = 0;
    if (a > 12 && listas.delete(i)) publicarListas();
  }
}
