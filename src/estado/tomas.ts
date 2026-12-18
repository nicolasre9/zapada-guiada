/*
 * Las tomas guardadas en este navegador. Van en su propia clave
 * (localStorage["zapada.tomas"]) y no en el estado de la zapada: ese se copia
 * entero cada vez que cambia algo, y no conviene arrastrar listas de notas.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import { leerToma, type Toma } from "@/core";

import { navegador } from "./zapada";

export interface EstadoTomas {
  /** De la más nueva a la más vieja. */
  lista: Toma[];
  /** Si el último cambio no se pudo guardar en el navegador (sin lugar). */
  sinGuardar: boolean;
}

/**
 * Cuántas tomas se guardan como mucho: el navegador da unos pocos megas y
 * una toma larga ocupa decenas de kilobytes. Se avisa antes de grabar.
 */
export const MAX_TOMAS = 100;

/** Versión del formato guardado. */
const VERSION = 1;
export const CLAVE_TOMAS = "zapada.tomas";

export const tiendaTomas = createStore<EstadoTomas>()(() => ({
  lista: [],
  sinGuardar: false,
}));

/** Si entra una toma más. */
export const hayLugar = () => tiendaTomas.getState().lista.length < MAX_TOMAS;

/**
 * Lee lo guardado. Nunca falla: si el texto no se entiende queda la lista
 * vacía, y las tomas que no cumplen el formato se descartan una por una.
 */
export function leerTomas(texto: string | null | undefined): Toma[] {
  let x: unknown;
  try {
    x = JSON.parse(texto || "{}");
  } catch {
    return [];
  }
  const l =
    x && typeof x == "object" && "tomas" in x && Array.isArray(x.tomas)
      ? (x.tomas as unknown[])
      : [];
  const ids = new Set<string>();
  const out: Toma[] = [];
  for (const y of l) {
    const t = leerToma(y);
    if (t && !ids.has(t.id)) {
      ids.add(t.id);
      out.push(t);
    }
  }
  return out;
}

/** El texto que se guarda. */
export const textoDeTomas = (lista: readonly Toma[]) =>
  JSON.stringify({ v: VERSION, tomas: lista });

/**
 * Carga las tomas guardadas y desde ahí guarda cada cambio. Se llama una
 * vez, en el cliente. Devuelve cómo dejar de guardar.
 */
export function iniciarTomas(almacen: Storage | null = navegador()) {
  let texto: string | null = null;
  try {
    texto = almacen?.getItem(CLAVE_TOMAS) ?? null;
  } catch {
    texto = null;
  }
  tiendaTomas.setState({ lista: leerTomas(texto), sinGuardar: false }, true);
  return tiendaTomas.subscribe((s, antes) => {
    if (s.lista == antes.lista) return;
    let ok = true;
    try {
      almacen?.setItem(CLAVE_TOMAS, textoDeTomas(s.lista));
    } catch {
      // sin lugar o sin permiso: se avisa y se sigue (queda hasta cerrar la página)
      ok = false;
    }
    if (s.sinGuardar == ok) tiendaTomas.setState({ sinGuardar: !ok });
  });
}

/** Un id nuevo para una toma. */
export function nuevoId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
}

/** El nombre de una toma nueva: "Toma 3 · Vuelta a casa" (sin repetir número). */
export function nombreNuevo(cancion: string) {
  const usados = tiendaTomas
    .getState()
    .lista.map((t) => /^Toma (\d+)/.exec(t.n)?.[1])
    .map(Number)
    .filter((k) => k > 0);
  return `Toma ${Math.max(0, ...usados) + 1} · ${cancion}`;
}

/** Guarda una toma: si ya estaba (mismo id) la reemplaza; si no, va primera. */
export function guardarToma(t: Toma) {
  tiendaTomas.setState(({ lista }) => {
    const k = lista.findIndex((x) => x.id == t.id);
    if (k < 0) return { lista: [t, ...lista] };
    const nueva = lista.slice();
    nueva[k] = t;
    return { lista: nueva };
  });
}

export function borrarToma(id: string) {
  tiendaTomas.setState(({ lista }) => ({
    lista: lista.filter((x) => x.id != id),
  }));
}

/** Le cambia el nombre (uno vacío no se acepta). */
export function renombrarToma(id: string, nombre: string) {
  const n = nombre.trim();
  if (!n) return;
  tiendaTomas.setState(({ lista }) => ({
    lista: lista.map((x) => (x.id == id ? { ...x, n } : x)),
  }));
}

/** Guarda una copia, primera en la lista. Devuelve la copia (o null, si no hay lugar). */
export function duplicarToma(
  id: string,
  copia: { id: string; creada: number } = {
    id: nuevoId(),
    creada: Date.now(),
  },
): Toma | null {
  const t = tiendaTomas.getState().lista.find((x) => x.id == id);
  if (!t || !hayLugar()) return null;
  const nueva: Toma = {
    ...(JSON.parse(JSON.stringify(t)) as Toma),
    ...copia,
    n: t.n + " (copia)",
  };
  tiendaTomas.setState(({ lista }) => ({ lista: [nueva, ...lista] }));
  return nueva;
}

/** La toma con ese id, o undefined. */
export const tomaGuardada = (id: string) =>
  tiendaTomas.getState().lista.find((x) => x.id == id);

export const useTomas = <T>(elegir: (s: EstadoTomas) => T) =>
  useStore(tiendaTomas, elegir);
