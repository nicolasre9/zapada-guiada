/*
 * Los cambios de la canción: acordes, tono, escala, género, compases,
 * guardar y borrar, y "Otros acordes". Cambian la canción en el lugar (como
 * la app original, que después la publica). Portado de la app original.
 */
import {
  CANCIONES,
  GENEROS,
  MODOS,
  acorde,
  desencontrados,
  md,
  mismoTono,
  pega,
  propios,
  tema,
  tonoDe,
  type AcordeId,
  type Azar,
  type GeneroId,
  type ModoId,
  type Tema,
  type Tono,
} from "@/core";

/** Lo que estos cambios tocan del estado de la app. */
export interface EstadoCanciones {
  song: Tema;
  /** Canciones propias. */
  mis: Tema[];
  bpm: number;
}

/** El tope de compases de una canción. */
export const MAX_COMPASES = 32;

const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** La canción de un valor de la lista: "t3" (incluida) o "m0" (propia). */
export function temaDe(v: string, mis: readonly Tema[]): Tema | undefined {
  if (!/^[tm]\d+$/.test(v)) return undefined;
  const i = +v.slice(1);
  if (v[0] == "t") return i < CANCIONES.length ? tema(i) : undefined;
  return mis[i];
}

/** El nombre de una canción nueva. */
export const NOMBRE_NUEVA = "Canción nueva";

/**
 * Una canción nueva, sin guardar, para escribirle los acordes: cuatro
 * compases del acorde de la tónica, con el género y el tempo de la de ahora.
 * El tono se deduce de los acordes que se escriban.
 */
export function cancionNueva(s: Tema): Tema {
  const t = `${s.k.r}:${MODOS[s.k.mo].m ? "m" : "M"}` as AcordeId;
  const c = [t, t, t, t];
  return {
    n: NOMBRE_NUEVA,
    g: s.g,
    k: tonoDe(c),
    a: 1,
    c,
    v: c.map(() => 0),
    bpm: s.bpm,
    p: null,
    rf: null,
    id: "",
  };
}

/** Al cambiar un tema de la lista, pasa a ser una versión propia. */
export function hacerPropia(s: Tema) {
  if (s.id[0] == "t") {
    s.n += " (mía)";
    s.t = "";
    s.id = "";
  }
}

/** Después de un cambio: el tono (si se detecta solo) y una versión por compás. */
export function ajustar(s: Tema) {
  if (s.a) s.k = tonoDe(s.c);
  while (s.v.length < s.c.length) s.v.push(s.v[s.v.length - 1] || 0);
  s.v.length = s.c.length;
}

/** Un cambio de la canción: la hace propia, la cambia y la ajusta. */
export function cambiarCancion(s: Tema, f: (s: Tema) => void) {
  hacerPropia(s);
  f(s);
  ajustar(s);
}

/**
 * Un cambio de acordes de a uno: si el tono era el que se detecta (como en
 * todas las canciones de la lista), sigue a los acordes nuevos; si no, la
 * guitarra quedaría tocando en el tono de antes. Si lo habías elegido vos y
 * es otro, se respeta.
 */
function cambiarCompases(s: Tema, f: (s: Tema) => void) {
  if (mismoTono(s.k, tonoDe(s.c))) s.a = 1;
  cambiarCancion(s, f);
}

/** Acordes nuevos (ya leídos); los compases que no cambian conservan su versión. */
export function cambiarAcordes(s: Tema, c: AcordeId[]) {
  if (s.id[0] == "t") Object.assign(s, { n: "Mi canción", t: "", id: "" });
  cambiarCancion(s, (s) => {
    s.v = c.map((x, i) => (s.c[i] == x ? s.v[i] : 0));
    s.c = c;
    s.a = 1;
  });
}

/**
 * El tono: "a" lo detecta de los acordes; un número lleva la canción entera
 * (los acordes y la guitarra) a esa nota; un tono completo solo dice en cuál
 * están los acordes, sin moverlos (los mismos pueden ser La menor o Do mayor).
 */
export function cambiarTono(s: Tema, v: number | "a" | Tono) {
  if (v == "a")
    cambiarCancion(s, (s) => {
      s.a = 1;
    });
  else if (typeof v == "number") {
    // si no coincidían, primero la guitarra vuelve al tono de los acordes
    if (desencontrados(s.c, s.k)) s.k = tonoDe(s.c);
    s.a = 0;
    transponer(s, v - s.k.r);
  } else
    cambiarCancion(s, (s) => {
      s.a = 0;
      s.k = { ...v };
    });
}

export const cambiarEscala = (s: Tema, mo: ModoId) =>
  cambiarCancion(s, (s) => {
    s.a = 0;
    s.k = { ...s.k, mo };
  });

/** Corre toda la canción d semitonos. */
export const transponer = (s: Tema, d: number) =>
  cambiarCancion(s, (s) => {
    s.c = s.c.map((x) => {
      const [r, q] = x.split(":");
      return md(+r + d) + ":" + q;
    });
    s.k = { ...s.k, r: md(s.k.r + d) };
  });

/** Otro género: el patrón vuelve al del género y el tempo al suyo. */
export function cambiarGenero(E: EstadoCanciones, g: GeneroId) {
  const s = E.song;
  hacerPropia(s);
  s.g = g;
  s.p = null;
  s.bpm = E.bpm = GENEROS[g].bpm;
}

/** Cambia el acorde del compás i; si el nuevo no tiene versión con atmósfera, la simple. */
export const ponerAcorde = (
  s: Tema,
  i: number,
  id: AcordeId,
  versiones: (i: number) => readonly unknown[],
) =>
  cambiarCompases(s, (s) => {
    s.c[i] = id;
    if (versiones(i).length < 2) s.v[i] = 0;
  });

/** Repite el compás i justo después. Devuelve si se pudo. */
export function agregarCompas(s: Tema, i: number) {
  if (s.c.length >= MAX_COMPASES) return false;
  cambiarCancion(s, (s) => {
    s.c.splice(i + 1, 0, s.c[i]);
    s.v.splice(i + 1, 0, s.v[i]);
  });
  return true;
}

/** Quita el compás i (siempre queda uno). Devuelve si se pudo. */
export function quitarCompas(s: Tema, i: number) {
  if (s.c.length < 2) return false;
  cambiarCompases(s, (s) => {
    s.c.splice(i, 1);
    s.v.splice(i, 1);
  });
  return true;
}

const nombreLimpio = (n: string) => n.trim() || "Mi canción";

/**
 * El nombre con que quedaría, si ya lo tiene otra canción propia (guardar la
 * reemplazaría), o null si no pisa a ninguna.
 */
export function pisaA(
  E: Pick<EstadoCanciones, "song" | "mis">,
  nombre: string,
) {
  const n = nombreLimpio(nombre);
  const i = E.mis.findIndex((m) => m.n == n);
  return i < 0 || E.song.id == "m" + i ? null : n;
}

/** Un nombre que no está entre las propias: "Mi canción 2". */
export function nombreDeCopia(mis: readonly Tema[], nombre: string) {
  const n = nombreLimpio(nombre);
  let i = 2;
  while (mis.some((m) => m.n == `${n} ${i}`)) i++;
  return `${n} ${i}`;
}

/** Guarda la canción entre las propias con ese nombre (reemplaza la del mismo nombre). */
export function guardarCancion(E: EstadoCanciones, nombre: string) {
  const n = nombreLimpio(nombre);
  const s = E.song;
  s.n = n;
  let i = E.mis.findIndex((m) => m.n == n);
  if (i < 0) i = E.mis.length;
  s.id = "m" + i;
  s.bpm = E.bpm;
  E.mis[i] = copia(s);
  return n;
}

/** La borra de las propias; sigue abierta, sin guardar. */
export function borrarCancion(E: EstadoCanciones) {
  E.mis.splice(+E.song.id.slice(1), 1);
  E.song.id = "";
}

/** La abierta es "m" y su lugar entre las propias: la corre d lugares desde i. */
function correrAbierta(E: EstadoCanciones, i: number, d: number) {
  const k = +E.song.id.slice(1);
  if (E.song.id[0] == "m" && k >= i) E.song.id = "m" + (k + d);
}

/** Una canción propia que se borró de la lista. */
export interface Quitada {
  i: number;
  cancion: Tema;
  /** Era la que estaba abierta (sigue abierta, sin guardar). */
  abierta: boolean;
}

/** Borra la propia i, abierta o no. */
export function quitarPropia(E: EstadoCanciones, i: number): Quitada {
  const abierta = E.song.id == "m" + i;
  const [cancion] = E.mis.splice(i, 1);
  if (abierta) E.song.id = "";
  else correrAbierta(E, i, -1);
  return { i, cancion, abierta };
}

/** Devuelve a su lugar una que se borró. */
export function reponerPropia(E: EstadoCanciones, q: Quitada) {
  const i = Math.min(q.i, E.mis.length);
  const x = copia(q.cancion);
  if (E.mis.some((m) => m.n == x.n)) x.n = nombreDeCopia(E.mis, x.n);
  correrAbierta(E, i, 1);
  E.mis.splice(i, 0, x);
  if (q.abierta && !E.song.id && E.song.n == x.n) E.song.id = "m" + i;
}

/** Le cambia el nombre a la propia i (y a la abierta, si es esa). */
export function renombrarPropia(E: EstadoCanciones, i: number, nombre: string) {
  const otras = E.mis.filter((_, k) => k != i);
  let n = nombreLimpio(nombre);
  if (otras.some((m) => m.n == n)) n = nombreDeCopia(otras, n);
  E.mis[i].n = n;
  if (E.song.id == "m" + i) E.song.n = n;
}

/** Si la canción abierta es propia, guarda sus cambios en la lista. */
export function actualizarPropia(E: EstadoCanciones) {
  const i = +E.song.id.slice(1);
  if (E.song.id[0] == "m" && E.mis[i]) E.mis[i] = copia(E.song);
}

/** Abre una canción (una copia) con su tempo. */
export function abrir(E: EstadoCanciones, s: Tema) {
  E.song = copia(s);
  E.bpm = E.song.bpm;
}

/**
 * "Otros acordes": cuatro acordes nuevos dentro del mismo tono, que se
 * encadenan bien, empiezan casi siempre en la tónica y no repiten los de
 * ahora. En los géneros pesados, con quintas.
 */
export function sorprender(s: Tema, azar: Azar) {
  const rnd = () => azar.siguiente();
  const k = s.k;
  const P = propios(k).filter(
    (x) => !acorde(x).t.includes(6) && !acorde(x).t.includes(8),
  );
  const T = P[0];
  const q =
    GENEROS[s.g].snd == "pesada"
      ? (x: AcordeId) => acorde(x).r + ":5"
      : (x: AcordeId) => x;
  let c: AcordeId[];
  let t = 0;
  do {
    c = [rnd() < 0.6 ? T : azar.elegir(P)];
    while (c.length < 4) {
      const l = P.map((x) => [x, pega(c[c.length - 1], x, k)] as const).filter(
        ([, w]) => w > 0,
      );
      let r = rnd() * l.reduce((a, b) => a + b[1], 0);
      let i = 0;
      while (i < l.length - 1 && (r -= l[i][1]) > 0) i++;
      c.push(l[i][0]);
    }
  } while (
    ++t < 60 &&
    (!c.includes(T) ||
      c[3] == c[0] ||
      new Set(c).size < 3 ||
      c.map(q).join() == s.c.join())
  );
  const nuevos = c;
  cambiarCancion(s, (s) => {
    s.a = 0;
    s.c = nuevos.map(q);
    s.v = nuevos.map(() => (["balada", "ambiental"].includes(s.g) ? 1 : 0));
  });
}
