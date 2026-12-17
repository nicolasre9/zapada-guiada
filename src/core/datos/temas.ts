import { lee } from "../teoria/cifrado";
import type { AcordeId, Tono } from "../teoria/tipos";
import { CANCIONES } from "./canciones";
import { GENEROS } from "./generos";
import type { GeneroId } from "./tipos";

/** Una canción lista para tocar (el formato que se guarda en localStorage). */
export interface Tema {
  n: string;
  g: GeneroId;
  k: Tono;
  /** 1 si el tono se detecta solo a partir de los acordes. */
  a: 0 | 1;
  c: AcordeId[];
  /** Qué versión de cada acorde se toca (0 simple, 1 con atmósfera). */
  v: number[];
  bpm: number;
  /** Patrón de mano derecha propio, o null para el del género. */
  p: string | null;
  rf: unknown;
  id: string;
  t?: string;
}

/** Arma la canción incluida número i. */
export function tema(i: number): Tema {
  const [n, g, r, mo, t, x, bpm] = CANCIONES[i];
  const c = lee(t).c;
  return {
    n,
    g,
    k: { r, mo },
    a: 0,
    c,
    v: c.map(() =>
      (g == "balada" && i != 4) || g == "ambiental" || g == "power" ? 1 : 0,
    ),
    bpm: bpm || GENEROS[g].bpm,
    p: null,
    rf: null,
    id: "t" + i,
    t: x,
  };
}
