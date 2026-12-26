/*
 * Lo que la página le dice a quien toca: qué es la nota que sonó, cómo
 * terminó la frase, qué hacer en cada modo y cómo salió el solo. Portado de
 * la app original. `nombres` son los nombres de las notas en el tono que
 * suena (Do, Re, ... con sostenidos o bemoles; ver notacionDe).
 */
import { iv, kind, type Acorde, type TipoDeNota } from "@/core";

/** Cada intervalo sobre la fundamental del acorde, en palabras. */
export const INTERVALOS = [
  "fundamental",
  "segunda bajada",
  "novena",
  "tercera menor",
  "tercera mayor",
  "cuarta",
  "cuarta aumentada",
  "quinta",
  "sexta bajada",
  "sexta",
  "séptima menor",
  "séptima mayor",
];

/** Cada intervalo como grado (para las etiquetas del mástil). */
export const GRADOS = [
  "1",
  "b2",
  "9",
  "b3",
  "3",
  "4",
  "#4",
  "5",
  "b6",
  "6",
  "b7",
  "7",
];

export const TIPO: Record<TipoDeNota, string> = {
  r: "reposo",
  c: "color",
  t: "tensión",
};

type Nombres = readonly string[];
const nombre = (nombres: Nombres, m: number) => nombres[((m % 12) + 12) % 12];

/** "traste 5" o "al aire". */
export const traste = (f: number) => (f ? "traste " + f : "al aire");

/** "3ª cuerda, traste 9". */
export const posicion = (s: number, f: number) => `${s}ª cuerda, ${traste(f)}`;

/**
 * Qué es la nota m sobre el acorde que suena (cifrado: su nombre, "Am").
 * Si es tensión, a dónde bajar; si no está en el mapa, que se use de paso.
 */
export function textoDeNota(
  n: { m: number; f: number },
  c: Acorde,
  cifrado: string,
  enElMapa: boolean,
  nombres: Nombres,
) {
  const N = nombre(nombres, n.m);
  if (!enElMapa)
    return `${N} no está entre las notas del mapa sobre ${cifrado}. Si te gustó, usala de paso.`;
  const k = kind(n.m, c);
  const que =
    k == "t"
      ? "tensión. Ahora " +
        (n.f ? "bajá un traste, a " : "resolvé en otra cuerda, en ") +
        nombre(nombres, n.m + 11)
      : TIPO[k];
  return `${N} sobre ${cifrado}: ${INTERVALOS[iv(n.m, c)]}, ${que}.`;
}

/** Una nota del micrófono que no está en los trastes que se ven. */
export function textoFueraDeLaVista(
  m: number,
  ultimoTraste: number,
  c: Acorde,
  cifrado: string,
  nombres: Nombres,
) {
  const N = nombre(nombres, m);
  return {
    posicion:
      N + (m > 64 + ultimoTraste ? ", traste " + (m - 64) : ", fuera del mapa"),
    texto: `${N} sobre ${cifrado}: ${TIPO[kind(m, c)]}. Está fuera de los trastes que se ven.`,
  };
}

/** Un bend que llegó hasta m. */
export function textoDeBend(
  m: number,
  desde: { s: number; f: number },
  c: Acorde,
  cifrado: string,
  nombres: Nombres,
) {
  return {
    posicion: `${posicion(desde.s, desde.f)}, bend`,
    texto: `Bend hasta ${nombre(nombres, m)} sobre ${cifrado}: ${INTERVALOS[iv(m, c)]}, ${TIPO[kind(m, c)]}.`,
  };
}

/** Al escuchar un tipo de nota (en Ayuda); si es tensión, cómo baja. */
export function textoDeTipo(
  m: number,
  c: Acorde,
  cifrado: string,
  nombres: Nombres,
) {
  const T = kind(m, c) == "t";
  return `${nombre(nombres, m)} sobre ${cifrado}: ${INTERVALOS[iv(m, c)]}${
    T ? ", y baja a " + nombre(nombres, m - 1) : ""
  }.`;
}

/** Al terminar una frase de varias notas: cómo cerró. */
export function textoDeFrase(notas: number, ultima: TipoDeNota) {
  const como = {
    r: "cerró en reposo.",
    c: "quedó flotando.",
    t: "quedó abierta, en tensión.",
  }[ultima];
  return `Frase de ${notas} notas: ${como} Se prendió una luz en la costa.`;
}

/** La primera vez que tocás una tensión: qué es la flecha que sale de ella. */
export const PISTA_TENSION =
  "La flecha coral que sale de ella te muestra adónde ir.";

/**
 * Como textoDeFrase, con las pistas de la primera visita: la misión de Libre
 * cumplida (tres notas o más que cierran en reposo) y la primera luz.
 */
export function textoDeFraseConPista(
  notas: number,
  ultima: TipoDeNota,
  o: { mision: boolean; luz: boolean },
) {
  const base = textoDeFrase(notas, ultima).replace(
    " Se prendió una luz en la costa.",
    "",
  );
  const luz = o.luz
    ? " Mirá la costa, a la izquierda sobre el horizonte: se prendió tu primera luz. Cada frase que termines prende una, y con muchas, amanece."
    : " Se prendió una luz en la costa.";
  return `${o.mision ? "¡Misión cumplida! " : ""}${base}${luz}`;
}

export type ModoZapada = "libre" | "preg" | "solo" | "riff" | "base";

/** Título y texto de cada modo con la banda parada. */
export function textoEnReposo(o: {
  modo: ModoZapada;
  /** En el solo: la parte elegida, con su primera consigna. */
  seccion?: { n: string; t: readonly string[] };
  /** Nombre de la tónica (para las consignas del solo). */
  tonica: string;
  cancion: { n: string; t?: string };
}): { titulo: string; texto: string } {
  switch (o.modo) {
    case "solo":
      return {
        titulo: o.seccion!.n,
        texto: o.seccion!.t[0].replace("{T}", o.tonica),
      };
    case "base":
      return {
        titulo: o.cancion.n,
        texto:
          o.cancion.t ||
          "Todo lo demás se ajusta a estos acordes: el mapa, las frases, el solo y los riffs.",
      };
    case "riff":
      return {
        titulo: "Fábrica de riffs",
        texto:
          "Cambiá una pieza por vez hasta que aparezca algo tuyo. Después, zapá encima.",
      };
    case "preg":
      return {
        titulo: "Pregunta y respuesta",
        texto: "La página toca dos compases y te deja dos para contestar.",
      };
    default:
      return {
        titulo: "Zapada libre",
        texto: "Tocá donde quieras, acá o en tu guitarra.",
      };
  }
}

/**
 * Al terminar el solo: dónde estuvo la nota más aguda y dónde terminó.
 * `notas` son las tocadas, con la parte del solo (`sec`, 3 es el clímax).
 */
export function resumenDelSolo(
  notas: readonly { m: number; sec: number }[],
  secciones: readonly { n: string }[],
  tonica: number,
  nombres: Nombres,
) {
  if (notas.length <= 5)
    return "¿Se reconocía tu idea al volver? ¿Dejaste silencios? ¿La nota más aguda llegó recién en el clímax? Si alguna fue no, practicá esa parte sola.";
  const h = notas.reduce((a, b) => (b.m > a.m ? b : a));
  const l = notas[notas.length - 1];
  return `Tu nota más aguda fue ${nombre(nombres, h.m)}, en ${secciones[h.sec].n.toLowerCase()}${
    h.sec == 3
      ? ": justo donde tiene que estar"
      : ": probá guardarla para el clímax"
  }. Terminaste en ${nombre(nombres, l.m)}${
    l.m % 12 == tonica
      ? ", en casa"
      : "; para cerrar del todo, buscá " + nombre(nombres, tonica)
  }.`;
}

/** Cuántas notas de la pregunta salieron en orden al imitarla. */
export function notasEnOrden(
  pregunta: readonly (number | readonly number[])[],
  tocadas: readonly number[],
) {
  const a = pregunta.map((m) => [m].flat().map((x) => x % 12));
  const q = tocadas.map((m) => m % 12);
  const D = Array.from({ length: a.length + 1 }, () =>
    Array<number>(q.length + 1).fill(0),
  );
  a.forEach((x, i) =>
    q.forEach((y, j) => {
      D[i + 1][j + 1] = x.includes(y)
        ? D[i][j] + 1
        : Math.max(D[i][j + 1], D[i + 1][j]);
    }),
  );
  const h = D[a.length][q.length];
  return h == a.length
    ? `Te salieron las ${h} notas, en orden.`
    : `Te salieron ${h} de ${a.length} notas en orden.`;
}

/** En qué nota terminó la respuesta, sobre el acorde de ese momento. */
export function textoDelCierre(
  m: number,
  c: Acorde,
  cifrado: string,
  nombres: Nombres,
) {
  const que = {
    r: "reposo. Suena cerrada.",
    c: "color. Queda flotando.",
    t: "tensión. Quedó pidiendo algo: después de esa, bajá un traste.",
  }[kind(m, c)];
  return `Terminaste en ${nombre(nombres, m)} sobre ${cifrado}: ${INTERVALOS[iv(m, c)]}, ${que}`;
}

/**
 * La consigna de tu turno en pregunta y respuesta (que te toca lo dice la
 * etiqueta de la fase, no el título). k: 0 imitar, 1 cambiar
 * el final, 2 contestar con otra; `demo`: la página contesta; `cierre`: en
 * qué nota termina la respuesta de la página ("La, quinta de Am").
 */
export function consignaDeRespuesta(k: number, demo: boolean, cierre: string) {
  return {
    titulo: ["Imitala", "Cambiale el final", "Contestá con la tuya"][k],
    texto: demo
      ? [
          "Se repite tal cual, pero los acordes de abajo cambiaron: escuchá cómo cambia la sensación.",
          `Empieza igual y termina en ${cierre}.`,
          `Una idea nueva que cierra en ${cierre}.`,
        ][k]
      : [
          "Misma frase, mismo ritmo. No importa si te falta alguna nota.",
          "Mismo comienzo. La última nota, en un punto de reposo.",
          "Pocas notas. Dejá un silencio y terminá en reposo.",
        ][k],
  };
}
