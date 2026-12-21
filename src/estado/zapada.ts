/*
 * Estado de la app: lo que elige quien toca y lo que se guarda en el
 * navegador (localStorage.zapada). Vive en un store de Zustand para que los
 * componentes de React lo lean. La sesión (src/motor/sesion) lo usa como su
 * estado: lo cambia en el lugar y lo vuelve a publicar con `publicar` cada vez
 * que guarda.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

import {
  CALIDADES,
  GENEROS,
  MODOS,
  RANGOS,
  dificultad,
  lee,
  nivelDelMapa,
  tema,
  tonoDe,
  type Dificultad,
  type Rango,
  type Riff,
  type Sistema,
  type Tecnicas,
  type Tema,
  textoDeZonas,
  zonasElegidas,
} from "@/core";
import { VARIANTES, type VarianteId } from "@/components/mastil/geometria";
import type { Efectos, EstiloEnlaces } from "@/components/mastil/tipos";

export type { Efectos, EstiloEnlaces };

/**
 * Las formas de practicar, y "base": el editor de la canción, que no es un
 * modo más sino un lugar al que se entra con Editar canción y del que se
 * vuelve al modo de antes (`ant`).
 */
export type Modo = "libre" | "preg" | "solo" | "riff" | "base";
export type ModoDePractica = Exclude<Modo, "base">;
export const MODOS_DE_PRACTICA: readonly ModoDePractica[] = [
  "libre",
  "preg",
  "solo",
  "riff",
];
export const NOMBRE_DEL_MODO: Record<ModoDePractica, string> = {
  libre: "Libre",
  preg: "Frases",
  solo: "Solo",
  riff: "Riffs",
};
export type Etiqueta = "nota" | "traste" | "grado" | "dedo";

export interface Volumenes {
  /** Guitarra guía, guitarra de la banda, atmósfera, bajo y batería. */
  l: number;
  c: number;
  a: number;
  b: number;
  d: number;
}

/**
 * Lo que se guarda. Las claves cortas vienen de la app original y se
 * mantienen para no perder lo que cada navegador ya tiene guardado.
 */
export interface EstadoZapada {
  /** Versiones del formato guardado. */
  v2: number;
  v3: number;
  mode: Modo;
  /** El modo al que se vuelve al cerrar el editor de la canción. */
  ant: ModoDePractica;
  song: Tema;
  /** Canciones propias. */
  mis: Tema[];
  riff: Riff | null;
  /** Riffs guardados. */
  rfs: { n: string; r: Riff }[];
  bpm: number;
  vol: Volumenes;
  /** Sonido de la guitarra de la banda. */
  snd: "auto" | "limpia" | "crunch" | "pesada";
  /** Intensidad de la banda: 0 íntima, 1 banda, 2 explosión, 3 va creciendo. */
  int: number;
  /** En Libre: en vez de la banda, solo el clic del metrónomo. */
  clic: boolean;
  /** La tablatura siempre a la vista, abajo (en Libre, Frases y Solo). */
  flo: boolean;
  /** La leyenda de reposo, color y tensión, arriba del mástil. */
  ley: boolean;
  /** En Libre: mostrar las consignas arriba del mástil. */
  cns: boolean;
  /** Cómo se ven las tomas: por compases (con los acordes) o corrida. */
  tv: "compases" | "corrida";
  /** Notas a la vista: 0 tres, 1 cinco, 2 pentatónica, 3 escala completa. */
  lvl: number;
  zona: string;
  /** Cuánto mástil se ve (no por dónde se mueven las frases: eso es `zona`). */
  ran: Rango;
  dif: number;
  df: Dificultad;
  /** Subir la dificultad sola. */
  up: boolean;
  tec: Tecnicas;
  /** En el solo, quién toca: yo, turno o ej (ejemplo). */
  who: "yo" | "turno" | "ej";
  /** Duración del solo: 0 corto, 1 largo. */
  len: number;
  /** Mostrar una respuesta posible / el riff lo toca quien toca. */
  demo: boolean;
  call?: number;
  /** De oído: sin tablatura ni nota activa. */
  ear: boolean;
  left: boolean;
  lab: Etiqueta;
  /** Cómo se ve el mástil. */
  mv: VarianteId;
  enl: EstiloEnlaces;
  fx: Efectos;
  /** Luces de la costa: una letra (r, c o t) por frase terminada. */
  luces: string;
  /**
   * La primera visita: si ya se vio la bienvenida, los modos en los que ya
   * se entró (letras: l libre, p frases, s solo, r riffs) y las pistas que ya
   * salieron (t la primera tensión, l la primera luz, m la misión de Libre).
   */
  bv: boolean;
  vis: string;
  pis: string;
  /** Ajustes y Ayuda: pestaña abierta. */
  aj: string;
  ay: string;
  /** Afinación del afinador. */
  afin: string;
  /** Cómo se nombran las notas: Do Re Mi o C D E. */
  nn: Sistema;
  /** Micrófono: umbral en dB, modo parlante y dispositivo. */
  gate: number;
  parl: boolean;
  dev: string;
}

export function porDefecto(): EstadoZapada {
  const song = tema(0);
  return {
    v2: 1,
    v3: 1,
    mode: "libre",
    ant: "libre",
    song,
    mis: [],
    riff: null,
    rfs: [],
    bpm: song.bpm,
    vol: { l: 75, c: 68, a: 60, b: 65, d: 60 },
    snd: "auto",
    int: 1,
    clic: false,
    flo: true,
    ley: true,
    cns: true,
    tv: "compases",
    lvl: 1,
    zona: "todo",
    ran: "todo",
    dif: 4,
    df: { n: 2, f: 1, j: 2, t: 2 },
    up: false,
    tec: { h: 1, p: 1, s: 1, b: 1, v: 1 },
    who: "turno",
    len: 0,
    demo: false,
    ear: false,
    left: false,
    lab: "nota",
    mv: "acostada",
    enl: "renovados",
    fx: { onda: true, salto: true, brillo: true },
    luces: "",
    bv: false,
    vis: "",
    pis: "",
    aj: "banda",
    ay: "modo",
    afin: "est",
    nn: "do",
    gate: -48,
    parl: false,
    dev: "",
  };
}

type Guardado = Partial<EstadoZapada> & {
  prog?: string;
  mia?: { c: string[]; v: number[]; p: string | null };
};

const temaValido = (s: Tema | null | undefined) => {
  try {
    return (
      !!s &&
      s.c.length > 0 &&
      !!GENEROS[s.g] &&
      !!MODOS[s.k.mo] &&
      s.c.every((c) => !!CALIDADES[c.split(":")[1] as keyof typeof CALIDADES])
    );
  } catch {
    return false;
  }
};

/**
 * Lee lo guardado (de cualquier versión anterior) y lo completa con los
 * valores por defecto. Nunca falla: si algo no se entiende, se descarta.
 */
export function migrar(texto: string | null | undefined): EstadoZapada {
  const D = porDefecto();
  let o: Guardado = {};
  try {
    const x: unknown = JSON.parse(texto || "{}");
    if (x && typeof x == "object" && !Array.isArray(x)) o = x as Guardado;
  } catch {
    o = {};
  }
  const { prog, mia, ...resto } = o;
  const S: EstadoZapada & Record<string, unknown> = {
    ...D,
    ...resto,
    ran: resto.ran && resto.ran in RANGOS ? resto.ran : "todo",
    vol: { ...D.vol, ...resto.vol },
    tec: { ...D.tec, ...resto.tec },
    fx: { ...D.fx, ...resto.fx },
  };
  if (!(S.mv in VARIANTES)) S.mv = "acostada";
  if (S.enl != "renovados" && S.enl != "clasicos") S.enl = "renovados";
  if (S.tv != "corrida") S.tv = "compases";
  // antes de v2 el modo era otro concepto
  if (!o.v2) S.mode = "libre";
  // antes, Canción era un modo más: quien lo tenía guardado sigue en el
  // editor, y al cerrarlo vuelve a Libre
  if (!MODOS_DE_PRACTICA.includes(S.ant)) S.ant = "libre";
  if (!["nota", "traste", "grado", "dedo"].includes(S.lab)) S.lab = "nota";
  if (S.nn != "c") S.nn = "do";
  if (S.flo !== false) S.flo = true;
  if (S.ley !== false) S.ley = true;
  if (S.cns !== false) S.cns = true;
  // quien ya venía usando la app no necesita la bienvenida ni las pistas
  if (o.bv === undefined && (o.v2 || o.song || prog)) {
    S.bv = true;
    S.vis = "lpsr";
    S.pis = "tlm";
  }
  S.bv = !!S.bv;
  if (typeof S.vis != "string") S.vis = "";
  if (typeof S.pis != "string") S.pis = "";
  // en v3 se sumó la zona "al aire": las demás se corrieron un lugar
  if (!o.v3 && S.zona != "todo") S.zona = String(+S.zona + 1);
  S.v3 = 1;
  // una zona ("3") o varias ("3,4"); lo que no se entienda vuelve a todo
  S.zona = textoDeZonas(zonasElegidas(String(S.zona)) ?? []);

  // versión anterior: una progresión fija o "mi base", siempre en La menor
  if (!o.song && prog) {
    try {
      const i = ["casa", "niebla", "abismo", "luna"].indexOf(prog);
      const bpm = (o.bpm as number) || 66;
      if (prog == "mia" && mia) {
        const c = lee(mia.c.map((x) => (x == "F" ? "Fmaj7" : x)).join(" ")).c;
        S.song = {
          n: "Mi base",
          g: "balada",
          k: tonoDe(c),
          a: 1,
          c,
          v: mia.v,
          bpm,
          p: mia.p,
          rf: null,
          id: "",
        };
      } else if (i >= 0) S.song = { ...tema(i), bpm };
      S.snd = "auto";
    } catch {
      S.song = D.song;
    }
  }
  if (!temaValido(S.song)) S.song = tema(0);
  S.bpm = S.song.bpm;
  return S;
}

/** El store. Arranca con los valores por defecto (igual en el servidor). */
export const tiendaZapada = createStore<EstadoZapada>()(porDefecto);

const CLAVE = "zapada";

/**
 * Carga lo guardado en el navegador y desde ahí guarda cada cambio. Se llama
 * una vez, en el cliente, después de hidratar.
 */
export function iniciarEstado(almacen: Storage | null = navegador()) {
  let texto: string | null = null;
  try {
    texto = almacen?.getItem(CLAVE) ?? null;
  } catch {
    texto = null;
  }
  tiendaZapada.setState(migrar(texto), true);
  tiendaZapada.subscribe((s) => {
    try {
      almacen?.setItem(CLAVE, JSON.stringify(s));
    } catch {
      // sin lugar o sin permiso: se sigue sin guardar
    }
  });
  return tiendaZapada.getState();
}

/** El localStorage del navegador, o null si no hay (en el servidor) o no deja. */
export function navegador(): Storage | null {
  try {
    return typeof localStorage == "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Publica el estado que la sesión modificó en el lugar, como un objeto
 * nuevo para que React se entere.
 * La copia pasa por JSON: queda igual a lo que se guarda.
 */
export const publicar = (s: EstadoZapada) =>
  tiendaZapada.setState(JSON.parse(JSON.stringify(s)) as EstadoZapada, true);

/** Cambia una parte del estado desde React; la sesión se entera y reacciona. */
export const cambiar = (parcial: Partial<EstadoZapada>) =>
  tiendaZapada.setState(parcial);

/** Hook para leer una parte del estado desde React. */
export const useZapada = <T>(elegir: (s: EstadoZapada) => T) =>
  useStore(tiendaZapada, elegir);

/** Abre el editor de la canción; al cerrarlo se vuelve al modo de ahora. */
export function editarCancion() {
  const { mode } = tiendaZapada.getState();
  if (mode != "base") cambiar({ mode: "base", ant: mode });
}

/** Cierra el editor de la canción y vuelve al modo en el que se estaba. */
export function cerrarEditor() {
  const { mode, ant } = tiendaZapada.getState();
  if (mode == "base") cambiar({ mode: ant });
}

/**
 * El nivel (1 a 10): mueve juntos las frases (dificultad y sus ajustes finos)
 * y cuántas notas hay en el mapa.
 */
export const ponerNivel = (nivel: number) => {
  const dif = Math.max(1, Math.min(10, Math.round(nivel)));
  cambiar({ dif, df: dificultad(dif), lvl: nivelDelMapa(dif) });
};

/** La letra de cada modo en `vis` (los modos en los que ya se entró). */
export const LETRA_DEL_MODO: Record<ModoDePractica, string> = {
  libre: "l",
  preg: "p",
  solo: "s",
  riff: "r",
};

/** Si ya se entró alguna vez en el modo (y se vio su línea). */
export const yaVisto = (vis: string, modo: ModoDePractica) =>
  vis.includes(LETRA_DEL_MODO[modo]);

/** Da por visto un modo: no vuelve a mostrar su línea. */
export function marcarVisto(modo: ModoDePractica) {
  const { vis } = tiendaZapada.getState();
  if (!yaVisto(vis, modo)) cambiar({ vis: vis + LETRA_DEL_MODO[modo] });
}

/** Cierra la bienvenida; con un modo, entra en él. */
export function cerrarBienvenida(modo?: ModoDePractica) {
  cambiar(modo ? { bv: true, mode: modo } : { bv: true });
}

/** Vuelve a abrir la bienvenida (desde la Ayuda), con las líneas de cada modo. */
export function verBienvenida() {
  const { mode } = tiendaZapada.getState();
  cambiar({ bv: false, vis: "", mode: mode == "base" ? "libre" : mode });
}
