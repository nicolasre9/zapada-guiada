/*
 * Manejar lo guardado desde Mis creaciones: borrar (y deshacerlo un rato
 * después), renombrar y bajar cualquier creación, sea del tipo que sea. Las
 * canciones pasan por la sesión, que sabe cuál está abierta y lleva el
 * historial del editor.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import { sinRepetir, type Creacion } from "./creaciones";
import { acciones } from "./puente";
import { abrirToma, tiendaToma } from "./toma";
import { borrarToma, renombrarToma, tiendaTomas } from "./tomas";
import { cambiar, tiendaZapada } from "./zapada";

/** Lo último que se borró, mientras se puede deshacer. */
export interface Borrada {
  tipo: Creacion["tipo"];
  nombre: string;
  reponer: () => void;
}

export const tiendaBorrada = createStore<{ borrada: Borrada | null }>()(() => ({
  borrada: null,
}));

export const useBorrada = () => useStore(tiendaBorrada, (s) => s.borrada);

export const olvidarBorrada = () => tiendaBorrada.setState({ borrada: null });

/** La lista con x otra vez en su lugar (o al final, si se acortó). */
const conOtraVez = <T>(l: readonly T[], i: number, x: T) => [
  ...l.slice(0, i),
  x,
  ...l.slice(i),
];

/** La saca de su lista. Devuelve cómo reponerla, o null si ya no estaba. */
function sacar({ tipo, clave }: Creacion): (() => void) | null {
  const S = tiendaZapada.getState();
  if (tipo == "cancion")
    return S.mis[+clave] ? acciones.quitarCancion(+clave) : null;
  if (tipo == "toma") {
    const { lista } = tiendaTomas.getState();
    const i = lista.findIndex((t) => t.id == clave);
    if (i < 0) return null;
    const t = lista[i];
    if (tiendaToma.getState().suena == clave) acciones.pararToma();
    if (tiendaToma.getState().abierta == clave) abrirToma(null);
    borrarToma(clave);
    return () =>
      tiendaTomas.setState((s) => ({ lista: conOtraVez(s.lista, i, t) }));
  }
  if (tipo == "frase") {
    const i = S.frs.findIndex((f) => f.id == clave);
    if (i < 0) return null;
    const f = S.frs[i];
    cambiar({ frs: S.frs.filter((x) => x != f) });
    return () =>
      cambiar({ frs: conOtraVez(tiendaZapada.getState().frs, i, f) });
  }
  const i = +clave;
  const x = S.rfs[i];
  if (!x) return null;
  cambiar({ rfs: S.rfs.filter((y) => y != x) });
  return () => {
    const { rfs } = tiendaZapada.getState();
    // si en el medio se guardó otro con ese nombre, con un número
    const n = sinRepetir(
      x.n,
      rfs.map((y) => y.n),
    );
    cambiar({ rfs: conOtraVez(rfs, i, { ...x, n }) });
  };
}

/** Borra una creación y ofrece deshacerlo. */
export function borrarCreacion(c: Creacion) {
  const reponer = sacar(c);
  if (reponer)
    tiendaBorrada.setState({
      borrada: { tipo: c.tipo, nombre: c.nombre, reponer },
    });
}

/** Devuelve lo último que se borró. */
export function deshacerBorrado() {
  const { borrada } = tiendaBorrada.getState();
  olvidarBorrada();
  borrada?.reponer();
}

/** Le cambia el nombre (uno vacío no se acepta). */
export function renombrarCreacion({ tipo, clave }: Creacion, nombre: string) {
  const n = nombre.trim();
  if (!n) return;
  const S = tiendaZapada.getState();
  if (tipo == "toma") renombrarToma(clave, n);
  else if (tipo == "cancion") acciones.renombrarCancion(+clave, n);
  else if (tipo == "frase")
    cambiar({ frs: S.frs.map((f) => (f.id == clave ? { ...f, n } : f)) });
  else {
    const otros = S.rfs.filter((_, i) => i != +clave).map((x) => x.n);
    cambiar({
      rfs: S.rfs.map((x, i) =>
        i == +clave ? { ...x, n: sinRepetir(n, otros) } : x,
      ),
    });
  }
}
