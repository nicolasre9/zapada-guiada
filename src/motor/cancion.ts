/*
 * Los cambios de la canción: acordes, tono, escala, género, compases,
 * guardar y borrar, y "Sorprendeme". Cambian la canción en el lugar (como
 * la app original, que después la publica). Portado de la app original.
 */
import {
  GENEROS,
  acorde,
  md,
  pega,
  propios,
  tonoDe,
  type AcordeId,
  type Azar,
  type GeneroId,
  type ModoId,
  type Tema,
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

/** Acordes nuevos (ya leídos); los compases que no cambian conservan su versión. */
export function cambiarAcordes(s: Tema, c: AcordeId[]) {
  if (s.id[0] == "t") Object.assign(s, { n: "Mi canción", t: "", id: "" });
  cambiarCancion(s, (s) => {
    s.v = c.map((x, i) => (s.c[i] == x ? s.v[i] : 0));
    s.c = c;
    s.a = 1;
  });
}

/** El tono elegido, o "a" para detectarlo de los acordes. */
export const cambiarTono = (s: Tema, v: number | "a") =>
  cambiarCancion(s, (s) => {
    if (v == "a") s.a = 1;
    else {
      s.a = 0;
      s.k = { ...s.k, r: +v };
    }
  });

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
  cambiarCancion(s, (s) => {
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
  cambiarCancion(s, (s) => {
    s.c.splice(i, 1);
    s.v.splice(i, 1);
  });
  return true;
}

/** Guarda la canción entre las propias con ese nombre (reemplaza la del mismo nombre). */
export function guardarCancion(E: EstadoCanciones, nombre: string) {
  const n = nombre.trim() || "Mi canción";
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
 * "Sorprendeme": cuatro acordes nuevos dentro del mismo tono, que se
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
