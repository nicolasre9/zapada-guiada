/*
 * Editar una toma nota por nota. Cada operación devuelve una toma nueva (no
 * toca la que recibe) y dónde quedó la nota editada, o null si el cambio no se
 * puede hacer: un traste que no existe, dos notas a la vez en la misma
 * cuerda, una nota fuera de la toma o una técnica imposible.
 */
import { AL_AIRE } from "../generacion/mastil";
import type { Adorno, Llegada } from "../generacion/tipos";
import { alturaDe, largoDe, ordenarNotas } from "./conversion";
import {
  MAX_COMPASES,
  MAX_TRASTE,
  SEMICORCHEAS_POR_COMPAS,
  type Autor,
  type NotaToma,
  type Toma,
} from "./tipos";

/** El resultado de una edición: la toma nueva y el índice de la nota (-1 si se borró). */
export interface Edicion {
  toma: Toma;
  i: number;
}

/** Si dos notas en la misma cuerda sonarían a la vez. */
const sePisan = (a: NotaToma, b: NotaToma) =>
  a.s == b.s && a.b < b.b + b.d && b.b < a.b + a.d;

/** Si la nota n entra en la toma sin pisar a ninguna otra (salvo la i). */
export function entraLaNota(t: Toma, n: NotaToma, salvo = -1) {
  return (
    n.b >= 0 &&
    n.d >= 1 &&
    n.b + n.d <= largoDe(t) &&
    n.s >= 1 &&
    n.s <= 6 &&
    n.f >= 0 &&
    n.f <= MAX_TRASTE &&
    t.notas.every((o, k) => k == salvo || !sePisan(o, n))
  );
}

/** La nota que suena justo antes de la i (la última que empieza antes), si hay. */
export function notaAnterior(t: Toma, i: number): NotaToma | undefined {
  const n = t.notas[i];
  let mejor: NotaToma | undefined;
  for (const o of t.notas)
    if (
      o.b < n.b &&
      (!mejor || o.b > mejor.b || (o.b == mejor.b && o.s == n.s))
    )
      mejor = o;
  return mejor;
}

/**
 * Si la nota i puede llegar con la técnica t: un ligado sale de la nota
 * anterior, en la misma cuerda y sin silencio en el medio; el hammer-on sube,
 * el pull-off baja y el slide cambia de traste. No se liga después de un bend.
 */
export function llegadaPosible(t: Toma, i: number, ll: Llegada) {
  if (!ll) return true;
  const n = t.notas[i];
  const p = notaAnterior(t, i);
  if (!p || p.s != n.s || p.b + p.d < n.b || p.x == "b" || p.mu || n.mu)
    return false;
  if (ll == "h") return n.f > p.f;
  if (ll == "p") return n.f < p.f;
  return n.f != p.f;
}

/**
 * Arma la toma con las notas nuevas. Los ligados que el cambio dejó
 * imposibles (la nota de la que salían cambió de cuerda, se borró o pasó a
 * ser un bend) se sacan; los que ya venían así quedan como estaban.
 */
function armar(antes: Toma, nueva: Toma, editada?: NotaToma): Toma {
  const podian = new Set(
    antes.notas.filter((o, k) => o.t && llegadaPosible(antes, k, o.t)),
  );
  const notas = nueva.notas.map((o, k) =>
    o.t && (o == editada || podian.has(o)) && !llegadaPosible(nueva, k, o.t)
      ? { ...o, t: "" as const }
      : o,
  );
  return { ...nueva, notas };
}

/** Reemplaza la nota i por n (o la agrega si i es -1) y ordena. */
function poner(t: Toma, i: number, n: NotaToma): Edicion | null {
  if (!entraLaNota(t, n, i)) return null;
  const notas = t.notas.slice();
  if (i < 0) notas.push(n);
  else notas[i] = n;
  const orden = ordenarNotas(notas);
  const k = orden.indexOf(n);
  return { toma: armar(t, { ...t, notas: orden }, n), i: k };
}

const valida = (t: Toma, i: number) =>
  Number.isInteger(i) && i >= 0 && i < t.notas.length;

/**
 * Pasa la nota a la cuerda vecina (dir 1: más grave, -1: más aguda) sin
 * cambiar lo que suena: el traste se corre lo que haga falta.
 */
export function moverDeCuerda(t: Toma, i: number, dir: 1 | -1) {
  if (!valida(t, i)) return null;
  const n = t.notas[i];
  const s = n.s + dir;
  if (s < 1 || s > 6) return null;
  const f = alturaDe(n.s, n.f) - AL_AIRE[s - 1];
  return poner(t, i, { ...n, s, f });
}

/** Cambia el traste (y con él, la nota). */
export function cambiarTraste(t: Toma, i: number, f: number) {
  if (!valida(t, i) || !Number.isInteger(f)) return null;
  return poner(t, i, { ...t.notas[i], f });
}

/** Cómo se llega a la nota: "" (con púa), hammer-on, pull-off o slide. */
export function ponerLlegada(t: Toma, i: number, ll: Llegada) {
  if (!valida(t, i) || !llegadaPosible(t, i, ll)) return null;
  return poner(t, i, { ...t.notas[i], t: ll });
}

/** Bend (con cuántos semitonos sube), vibrato o nada. */
export function ponerAdorno(t: Toma, i: number, x: Adorno, sube?: number) {
  if (!valida(t, i)) return null;
  if (
    x == "b" &&
    sube != null &&
    !(Number.isInteger(sube) && sube >= 1 && sube <= 3)
  )
    return null;
  const n: NotaToma = { ...t.notas[i], x };
  delete n.sube;
  if (x == "b" && sube != null) n.sube = sube;
  return poner(t, i, n);
}

/** Palm mute (pm) o silenciada (mu). */
export function ponerMarca(t: Toma, i: number, k: "pm" | "mu", si: boolean) {
  if (!valida(t, i)) return null;
  const n: NotaToma = { ...t.notas[i] };
  if (si) n[k] = true;
  else delete n[k];
  return poner(t, i, n);
}

/** Cambia la duración (en semicorcheas). */
export function cambiarDuracion(t: Toma, i: number, d: number) {
  if (!valida(t, i) || !Number.isInteger(d)) return null;
  return poner(t, i, { ...t.notas[i], d });
}

/** Corre la nota db semicorcheas (negativo: antes). */
export function moverEnElTiempo(t: Toma, i: number, db: number) {
  if (!valida(t, i) || !Number.isInteger(db)) return null;
  const n = t.notas[i];
  return poner(t, i, { ...n, b: n.b + db });
}

/** Borra la nota i. */
export function borrarNota(t: Toma, i: number): Edicion | null {
  if (!valida(t, i)) return null;
  const nueva = { ...t, notas: t.notas.filter((_, k) => k != i) };
  return { toma: armar(t, nueva), i: -1 };
}

/** Lo que hace falta para agregar una nota a mano. */
export interface NotaNueva {
  b: number;
  d: number;
  s: number;
  f: number;
  de?: Autor;
}

/**
 * Agrega una nota con púa, sin técnicas. Si cae después del final, la toma
 * se alarga los compases que hagan falta.
 */
export function insertarNota(t: Toma, nueva: NotaNueva) {
  const n: NotaToma = {
    b: nueva.b,
    d: nueva.d,
    s: nueva.s,
    f: nueva.f,
    t: "",
    x: "",
    de: nueva.de ?? "yo",
  };
  if (![n.b, n.d, n.s, n.f].every(Number.isInteger)) return null;
  const compases = Math.max(
    t.compases,
    Math.ceil((n.b + n.d) / SEMICORCHEAS_POR_COMPAS),
  );
  if (compases > MAX_COMPASES) return null;
  return poner({ ...t, compases }, -1, n);
}

/** Cambia cuántos compases dura la toma, sin cortar ninguna nota. */
export function ponerCompases(t: Toma, compases: number): Toma | null {
  if (!Number.isInteger(compases) || compases < 1 || compases > MAX_COMPASES)
    return null;
  const fin = compases * SEMICORCHEAS_POR_COMPAS;
  if (t.notas.some((n) => n.b + n.d > fin)) return null;
  return { ...t, compases };
}

/** Lo que hace falta para empezar una toma. */
export interface DatosDeToma {
  id: string;
  n: string;
  creada: number;
  bpm: number;
  acomp: Toma["acomp"];
  cancion: Toma["cancion"];
  /** En qué compás de la canción empieza (si falta, el primero). */
  desde?: number;
  compases?: number;
}

/** Una toma sin notas. La canción se copia: si después cambia, la toma no. */
export function tomaVacia(x: DatosDeToma): Toma {
  return {
    id: x.id,
    n: x.n,
    creada: x.creada,
    bpm: x.bpm,
    acomp: x.acomp,
    cancion: JSON.parse(JSON.stringify(x.cancion)) as Toma["cancion"],
    desde: x.desde ?? 0,
    compases: Math.min(MAX_COMPASES, Math.max(1, x.compases ?? 1)),
    notas: [],
  };
}
