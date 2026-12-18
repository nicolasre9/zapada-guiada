/*
 * La toma abierta (en Libre): cuál se ve, cuál suena y por dónde va, y el
 * editor: la nota elegida, el cursor donde se agrega la próxima, deshacer y
 * rehacer. Cada cambio se guarda solo. La lista de tomas guardadas está en
 * src/estado/tomas; la reproducción la lleva la sesión (src/motor/sesion).
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import {
  MAX_TRASTE,
  borrarNota,
  cambiarDuracion,
  cambiarTraste,
  insertarNota,
  largoDe,
  MAX_COMPASES,
  SEMICORCHEAS_POR_COMPAS,
  type Edicion,
  type Toma,
} from "@/core";

import { guardarToma, tomaGuardada } from "./tomas";

/** Dónde se agrega la próxima nota: semicorchea de la toma y cuerda. */
export interface Cursor {
  b: number;
  s: number;
}

export interface EstadoToma {
  /** La toma que se ve (su id), o null. */
  abierta: string | null;
  /** La que suena (su id), o null. */
  suena: string | null;
  /** Si suena más lenta. */
  lenta: boolean;
  /** Por dónde va: semicorchea de la toma, con fracción (null antes de la primera). */
  donde: number | null;
  /** Al terminar, que vuelva a empezar. */
  repetir: boolean;
  /** La nota elegida (su índice en la toma abierta), o null. */
  elegida: number | null;
  /** Dónde va la próxima nota que se toque en el mástil o se escriba, o null. */
  cursor: Cursor | null;
  /** Lo que dice el editor: por qué no se pudo, o qué se deshizo. */
  aviso: string;
  /** Las versiones anteriores (la última, la más reciente) y las deshechas. */
  atras: Toma[];
  adelante: Toma[];
  /** Cuánto duran las notas que se agregan (en semicorcheas). */
  duracion: number;
}

/** Cuántos cambios se pueden deshacer. */
export const MAX_HISTORIAL = 100;

export const tiendaToma = createStore<EstadoToma>()(() => ({
  abierta: null,
  suena: null,
  lenta: false,
  donde: null,
  repetir: false,
  elegida: null,
  cursor: null,
  aviso: "",
  atras: [],
  adelante: [],
  duracion: 4,
}));

export const useToma = <T>(elegir: (s: EstadoToma) => T) =>
  useStore(tiendaToma, elegir);

/** Abre una toma (o cierra la abierta, con null): el editor empieza de cero. */
export const abrirToma = (id: string | null) =>
  tiendaToma.setState({
    abierta: id,
    elegida: null,
    cursor: null,
    aviso: "",
    atras: [],
    adelante: [],
  });

export const alternarRepetir = () =>
  tiendaToma.setState((s) => ({ repetir: !s.repetir }));

/** La toma abierta, como está guardada. */
export const tomaAbierta = (): Toma | undefined => {
  const id = tiendaToma.getState().abierta;
  return id == null ? undefined : tomaGuardada(id);
};

/** Elige una nota (o ninguna): el cursor se va. */
export const elegirNota = (i: number | null) =>
  tiendaToma.setState({ elegida: i, cursor: null, aviso: "" });

/** Pone el cursor (o lo saca): la nota elegida se suelta. */
export function ponerCursor(c: Cursor | null) {
  const t = tomaAbierta();
  if (c && t) {
    const fin = Math.min(
      largoDe(t),
      MAX_COMPASES * SEMICORCHEAS_POR_COMPAS - 1,
    );
    c = {
      b: Math.max(0, Math.min(fin, Math.round(c.b))),
      s: Math.max(1, Math.min(6, Math.round(c.s))),
    };
  }
  tiendaToma.setState({ cursor: c, elegida: null, aviso: "" });
}

export const ponerDuracion = (d: number) =>
  tiendaToma.setState({ duracion: d });

/**
 * Hace un cambio en la toma abierta y lo guarda. Si no se puede, deja el
 * aviso `siNo` y devuelve false.
 */
export function editar(f: (t: Toma) => Edicion | null, siNo: string) {
  const t = tomaAbierta();
  if (!t) return false;
  const r = f(t);
  if (!r) {
    tiendaToma.setState({ aviso: siNo });
    return false;
  }
  guardarToma(r.toma);
  tiendaToma.setState((s) => ({
    atras: [...s.atras, t].slice(-MAX_HISTORIAL),
    adelante: [],
    elegida: r.i < 0 ? null : r.i,
    aviso: "",
  }));
  return true;
}

/** Un cambio a la nota elegida (si hay una). */
export function editarElegida(
  f: (t: Toma, i: number) => Edicion | null,
  siNo: string,
) {
  const i = tiendaToma.getState().elegida;
  return i != null && editar((t) => f(t, i), siNo);
}

/** Vuelve la toma a como estaba antes del último cambio (o al revés). */
function volver(desde: "atras" | "adelante", aviso: string) {
  const t = tomaAbierta();
  const s = tiendaToma.getState();
  const otra = s[desde].at(-1);
  if (!t || !otra) return false;
  guardarToma(otra);
  const hacia = desde == "atras" ? "adelante" : "atras";
  tiendaToma.setState({
    [desde]: s[desde].slice(0, -1),
    [hacia]: [...s[hacia], t].slice(-MAX_HISTORIAL),
    elegida:
      s.elegida != null && s.elegida < otra.notas.length ? s.elegida : null,
    aviso,
  });
  return true;
}

export const deshacer = () => volver("atras", "Se deshizo el último cambio.");
export const rehacer = () => volver("adelante", "Se rehízo el cambio.");

/**
 * Agrega una nota en el cursor, en la cuerda s y el traste f. Dura lo
 * elegido, o hasta la próxima nota de la cuerda si llega antes; la que
 * sonaba en la cuerda se corta (o se reemplaza, si empezaba ahí). El cursor
 * pasa al final de la nota nueva (para seguir agregando): devuelve dónde
 * quedó la nota, o null si no se pudo.
 */
export function agregarEnElCursor(s: number, f: number): number | null {
  const { cursor: c, duracion } = tiendaToma.getState();
  const t = tomaAbierta();
  if (!c || !t) return null;
  const b = c.b;
  const deLaCuerda = t.notas.filter((o) => o.s == s);
  if (f < 0 || f > MAX_TRASTE) {
    tiendaToma.setState({
      aviso: `El traste ${f} no existe: van del 0 al ${MAX_TRASTE}.`,
    });
    return null;
  }
  const proxima = Math.min(
    Infinity,
    ...deLaCuerda.filter((o) => o.b > b).map((o) => o.b),
  );
  const d = Math.max(1, Math.min(duracion, proxima - b));
  let i: number | null = null;
  const ok = editar((t) => {
    // como en la guitarra: la nota nueva corta la que sonaba en su cuerda
    // (y si empezaba en el mismo lugar, la reemplaza)
    const k = t.notas.findIndex((o) => o.s == s && o.b <= b && b < o.b + o.d);
    if (k >= 0) {
      const o = t.notas[k];
      const sin = o.b == b ? borrarNota(t, k) : cambiarDuracion(t, k, b - o.b);
      if (!sin) return null;
      t = sin.toma;
    }
    const r = insertarNota(t, { b, d, s, f });
    i = r?.i ?? null;
    return r;
  }, `No entra: la toma puede tener hasta ${MAX_COMPASES} compases.`);
  if (!ok) return null;
  tiendaToma.setState({ cursor: { b: b + d, s }, elegida: null });
  return i;
}

/**
 * Cambia el traste de la nota i sin elegirla: para la segunda cifra de un
 * traste que se está escribiendo en el cursor.
 */
export function retocarTraste(i: number, f: number) {
  const { cursor, elegida } = tiendaToma.getState();
  const ok = editar(
    (t) => cambiarTraste(t, i, f),
    `El traste ${f} no existe: van del 0 al ${MAX_TRASTE}.`,
  );
  if (ok) tiendaToma.setState({ cursor, elegida });
  return ok;
}
