/*
 * Textos y opciones del panel de Ajustes. Salen del estado y del núcleo
 * (src/core), igual que los armaba la app original.
 */
import {
  CANCIONES,
  GENEROS,
  MODOS,
  NIVELES_DIFICULTAD,
  NOMBRES_DIFICULTAD,
  PARAMETROS_DIFICULTAD,
  acorde,
  md,
  nivelDelMapa,
  conNotas,
  notacionDe,
  type Sistema,
  tema,
  zonasElegidas,
  type Dificultad,
  type Tema,
} from "@/core";
import type { EstadoZapada } from "@/estado/zapada";

/** "a, b y c". */
export const enLista = (l: readonly string[]) =>
  l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l.at(-1);

export const NIVELES = [
  "3 notas",
  "5 notas",
  "Pentatónica",
  "Escala completa",
] as const;

/** Qué notas trae cada nivel, con los nombres del tono de la canción. */
export function textoDelNivel(lvl: number, song: Tema, sistema: Sistema) {
  const { r, mo } = song.k;
  const M = MODOS[mo];
  const N = notacionDe(song.k, sistema).notas;
  const nombres = (l: readonly number[]) => enLista(l.map((x) => N[md(x + r)]));
  const mas = nombres(M.p.filter((x) => !M.t.includes(x)));
  const color = nombres(M.f.filter((x) => !M.p.includes(x)));
  const base = [
    `${nombres(M.t)}, en todo el mástil. Con estas tres alcanza para hacer frases: lo que cambia es el ritmo y dónde terminás.`,
    `Sumás ${mas}. Las frases usan solo las cuerdas del medio, que son las más cómodas.`,
    "Las mismas cinco notas, pero las frases ya usan todas las cuerdas.",
    mo == "blues"
      ? `Aparece ${color}, la nota del blues: va de paso, entre dos vecinas.`
      : `Aparecen ${color}, que son las que más color y tensión traen.`,
  ][lvl];
  const deAfuera = song.c.some((c) => {
    const a = acorde(c);
    return a.t.some((x) => !M.f.includes(md(a.r + x - r)));
  });
  return (
    base +
    (deAfuera
      ? " Cuando un acorde trae una nota de afuera del tono, el mapa la suma solo mientras dura ese acorde."
      : "")
  );
}

/** "La menor" (o "A menor"). */
export const nombreDelTono = (song: Pick<Tema, "k">, sistema: Sistema) =>
  `${notacionDe(song.k, sistema).notas[song.k.r]} ${MODOS[song.k.mo].n}`;

/** La descripción de la canción, o cuántos compases tiene y en qué tono. */
export const textoDelTema = (song: Tema, sistema: Sistema) =>
  conNotas(song.t ?? "", sistema) ||
  `${song.c.length} compases en ${nombreDelTono(song, sistema)}.`;

export interface TemaDeLaLista {
  /** "t3" (incluida) o "m0" (propia). */
  valor: string;
  nombre: string;
  /** "La menor", "Re mixolidio"... */
  tono: string;
  bpm: number;
}

/**
 * A qué tempo va a sonar una canción de la lista: el suyo o, en la de ahora,
 * el que está en uso y, si lo cambiaste, el original.
 */
export const textoDelTempo = (bpm: number, enUso: number | null) =>
  enUso == null
    ? `${bpm} BPM`
    : `${enUso} BPM en uso${enUso == bpm ? "" : ` · original ${bpm}`}`;

export interface GrupoDeTemas {
  nombre: string;
  temas: TemaDeLaLista[];
}

const deLaLista = (
  valor: string,
  t: Tema,
  sistema: Sistema,
): TemaDeLaLista => ({
  valor,
  nombre: t.n,
  tono: nombreDelTono(t, sistema),
  bpm: t.bpm,
});

/** Las canciones para elegir: las propias primero y las incluidas, por género. */
export function gruposDeTemas(
  mis: readonly Tema[],
  sistema: Sistema,
): GrupoDeTemas[] {
  const g: GrupoDeTemas[] = [];
  if (mis.length)
    g.push({
      nombre: "Mis canciones",
      temas: mis.map((m, i) => deLaLista("m" + i, m, sistema)),
    });
  for (const [id, gen] of Object.entries(GENEROS))
    g.push({
      nombre: gen.n,
      temas: CANCIONES.flatMap((t, i) =>
        t[1] == id ? [deLaLista("t" + i, tema(i), sistema)] : [],
      ),
    });
  return g;
}

/** Sin mayúsculas ni tildes, para buscar. */
const simple = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Los grupos con las canciones que coinciden con lo buscado (por nombre,
 * tono o género); sin los grupos que quedan vacíos.
 */
export function buscarTemas(
  grupos: readonly GrupoDeTemas[],
  busqueda: string,
): GrupoDeTemas[] {
  const b = simple(busqueda);
  if (!b) return [...grupos];
  return grupos.flatMap((g) => {
    const enGrupo = simple(g.nombre).includes(b);
    const temas = g.temas.filter(
      (t) => enGrupo || simple(t.nombre + " " + t.tono).includes(b),
    );
    return temas.length ? [{ ...g, temas }] : [];
  });
}

export const ZONAS_TEXTO: Record<string, string> = {
  todo: "Las frases arrancan en distintos lugares y cambian de zona con un slide. El solo sube por el mástil hasta el clímax.",
  0: "Junto a la cejuela, mezclando cuerdas al aire. La mano casi no se mueve.",
  1: "La zona de abajo, pegada a los acordes abiertos.",
  2: "La zona más cómoda para la mano. Buena para empezar.",
  3: "La zona del medio. Enseguida encontrás bends cómodos.",
  4: "La zona alta, para momentos intensos.",
  5: "Lo mismo que al aire hasta el 3, una octava más arriba.",
  6: "Bien agudo. Los trastes son más angostos: conviene tocar pocas notas y sostenerlas.",
};

const NOMBRE_ZONA = [
  "al aire a 3",
  "3 a 6",
  "5 a 8",
  "7 a 10",
  "9 a 12",
  "12 a 15",
  "14 a 17",
];

/** La explicación de la zona o las zonas elegidas ("todo", "3" o "3,4"). */
export function textoZonas(zona: string) {
  const l = zonasElegidas(zona);
  if (!l) return ZONAS_TEXTO.todo;
  if (l.length == 1) return ZONAS_TEXTO[l[0]];
  const nombres = l.map((z) => NOMBRE_ZONA[z]);
  const lista =
    nombres.slice(0, -1).join(", ") + " y " + nombres[nombres.length - 1];
  return `Las frases van y vienen entre ${lista}, y cambian de zona con un slide cuando son vecinas. Tocá una zona para sumarla o sacarla.`;
}

/** Qué quiere decir lo que muestran los puntos del mástil. */
export const PUNTOS_TEXTO: Record<EstadoZapada["lab"], string> = {
  nota: "El nombre de cada nota.",
  traste: "En qué traste está, como en una tablatura.",
  grado:
    "Qué lugar ocupa en el acorde: 1 es la nota que le da el nombre, 3 dice si es mayor o menor.",
  dedo: "Con qué dedo se pisa: 1 índice, 2 medio, 3 anular, 4 meñique, 0 al aire. Cambia con cada nota, siguiendo la mano; los que quedan vacíos piden moverla.",
};

export const ENLACES_TEXTO = {
  renovados:
    "El recorrido se dibuja al tocar, las tensiones fluyen hacia donde resuelven y de la última nota salen hilos hacia las que conviene tocar después.",
  clasicos: "Flechas rectas de tensión y arcos que siguen lo que tocaste.",
} as const;

/** Si los ajustes finos coinciden con un nivel de dificultad. */
export const esNivel = (dif: number, df: Dificultad) =>
  NIVELES_DIFICULTAD[dif - 1].join() ==
  PARAMETROS_DIFICULTAD.map(([k]) => df[k]).join();

/**
 * ¿Las frases y el mapa están en el nivel `dif`? Si se tocó algún ajuste
 * fino (de las frases o las notas del mapa), el nivel queda "a medida".
 */
export const enNivel = (s: Pick<EstadoZapada, "dif" | "df" | "lvl">) =>
  esNivel(s.dif, s.df) && s.lvl == nivelDelMapa(s.dif);

/** "4 de 10, fácil" o "A medida". */
export function textoDificultad(s: Pick<EstadoZapada, "dif" | "df" | "lvl">) {
  if (!enNivel(s)) return "A medida";
  return `${s.dif} de 10, ${NOMBRES_DIFICULTAD[s.dif].toLowerCase()}`;
}

/** Cuánto mástil se ve: las opciones, de la más amplia a las parciales. */
export const RANGOS_TEXTO = [
  ["todo", "Entero"],
  ["abajo", "0 a 8"],
  ["medio", "3 a 12"],
  ["arriba", "7 a 17"],
] as const;

export const TECNICAS = [
  ["h", "Hammer-on"],
  ["p", "Pull-off"],
  ["s", "Slide"],
  ["b", "Bend"],
  ["v", "Vibrato"],
  ["d", "Dobles cuerdas"],
] as const;

export const VOLUMENES = [
  ["l", "Guitarra guía"],
  ["c", "Guitarra de la banda"],
  ["a", "Atmósfera"],
  ["b", "Bajo"],
  ["d", "Batería"],
] as const;
