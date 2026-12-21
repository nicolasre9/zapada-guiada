/*
 * Lo que muestra la pantalla en cada momento, calculado sin tocar nada: la
 * tablatura, los compases de arriba, los botones de la barra y la nota
 * elegida del riff. La app lo publica en las tiendas de src/estado. Portado
 * de la app original.
 */
import type { EstadoTablatura } from "@/estado/tablatura";
import type { Boton } from "@/estado/pantalla";

import {
  notasDeTablatura,
  tituloDeTablatura,
  type NotaDeFrase,
} from "./escena";
import { traste } from "./textos";
import type { Marca } from "./tocada";

/** Si la banda ya llegó a la segunda mitad de la vuelta (compases 3 y 4). */
const segundaMitad = (corriendo: boolean, marca: Marca | null) =>
  corriendo && !!marca && (marca.s & 63) >= 32;

export interface DatosDeLaTablatura {
  modo: string;
  /** De oído: la tablatura tapada. */
  oido: boolean;
  /** El riff sigue los acordes (se nombran los dos que suenan). */
  riffSigueLosAcordes: boolean;
  /** Si en este modo se ve la pregunta y la respuesta (src/motor/tocada). */
  vePregunta: boolean;
  veRespuesta: boolean;
  /** La vuelta que suena (o la que espera, con la banda parada). */
  vuelta:
    | {
        call?: readonly NotaDeFrase[];
        ans?: readonly NotaDeFrase[];
        sec?: number;
      }
    | undefined;
  corriendo: boolean;
  marca: Marca | null;
  /** La nota que suena ahora. */
  sonando: unknown;
  /** La nota elegida del riff (id), si hay. */
  elegida: number | null | undefined;
  /** Cómo se escribe el acorde de cada compás de la ventana. */
  cifrado: (b: number) => string;
  /** Los nombres de las secciones del solo. */
  secciones: readonly { n: string }[];
}

/**
 * La tablatura: qué notas muestra (`lista`, o null si no cambia) y lo que se
 * publica en su tienda. Mientras contestás se ve la pregunta atenuada, salvo
 * cuando la página muestra la respuesta.
 */
export function tablatura(o: DatosDeLaTablatura): {
  lista: readonly NotaDeFrase[] | null;
  estado: Partial<EstadoTablatura>;
} {
  const p = o.vuelta;
  const riff = o.modo == "riff";
  if (!o.vePregunta || !p?.call)
    return { lista: null, estado: { visible: o.vePregunta } };
  const me = segundaMitad(o.corriendo, o.marca);
  const ans = me && o.veRespuesta;
  const lista = (ans ? p.ans : p.call) as readonly NotaDeFrase[];
  return {
    lista,
    estado: {
      visible: true,
      titulo: tituloDeTablatura({
        modo: o.modo,
        segunda: me,
        respuesta: ans,
        acordesDelRiff:
          riff && o.riffSigueLosAcordes
            ? [o.cifrado(me ? 2 : 0), o.cifrado(me ? 3 : 1)]
            : null,
        oido: o.oido,
        seccion: o.modo == "solo" ? o.secciones[p.sec!].n : undefined,
      }),
      cantidad: o.oido || riff ? "" : lista.length + " notas",
      parado: !o.corriendo,
      riff,
      oido: o.oido && !riff,
      atenuada: me && !ans,
      seleccionada: o.elegida ?? null,
      activa: lista.indexOf(o.sonando as NotaDeFrase),
      notas: notasDeTablatura(lista),
    },
  };
}

/**
 * Los compases de arriba: cuatro (o los que haya), y con la banda parada en
 * Libre, el botón para ver los que siguen.
 */
export function compases(o: {
  /** Cuántos compases tiene la canción. */
  total: number;
  modo: string;
  corriendo: boolean;
  cifrado: (b: number) => string;
  /** En qué compás de la canción cae cada uno de la ventana. */
  indice: (b: number) => number;
}) {
  const n = o.total;
  const k = Math.max(n < 4 ? n : 4, o.corriendo || o.modo != "base" ? 4 : 1);
  return {
    compases: [0, 1, 2, 3].slice(0, k).map((b) => o.cifrado(b)),
    numeros: [0, 1, 2, 3].slice(0, k).map((b) => o.indice(b) + 1),
    total: n,
    siguientes:
      n > 4 && !o.corriendo && o.modo == "libre"
        ? `Compases ${o.indice(0) + 1} a ${o.indice(3) + 1} de ${n}. Ver los que siguen`
        : null,
  };
}

const OTRA: Record<string, string> = {
  preg: "Otra frase",
  solo: "Otro solo",
  base: "Otros acordes",
  riff: "Otro riff",
  libre: "Otra consigna",
};

/** Los tres botones de la barra según el modo. */
export function botones(o: {
  modo: string;
  who: string;
  /** En Riff: la banda te deja el riff a vos. */
  call: boolean;
  /** En Libre: la página improvisa. */
  improvisa: boolean;
  /** En Frases: se ve una respuesta de la página. */
  demo: boolean;
  repetir: boolean;
}): { demo: Boton; otra: Boton; repetir: Boton } {
  const m = o.modo;
  const p = m == "preg";
  const lb = m == "libre";
  const ri = m == "riff";
  const texto = ri
    ? o.call
      ? "Que suene el riff"
      : "Lo toco yo"
    : lb
      ? o.improvisa
        ? "Ahora toco yo"
        : "Que improvise"
      : o.demo
        ? "Contesto yo"
        : "Ver respuesta";
  return {
    demo: {
      visible: p || lb || ri,
      texto,
      activo: ri ? o.call : lb ? o.improvisa : o.demo,
    },
    otra: { visible: !(m == "solo" && o.who == "yo"), texto: OTRA[m] },
    repetir: { visible: p, texto: "Repetir esta frase", activo: o.repetir },
  };
}

/** La nota elegida del riff, como se lee arriba del editor (o null). */
export function notaDelRiff(
  e: { m: number; mu?: number | boolean; n: { s: number; f: number } } | null,
  corriendo: boolean,
  nombres: readonly string[],
) {
  if (!e || corriendo) return null;
  return {
    texto: `${nombres[((e.m % 12) + 12) % 12]}, ${e.n.s}ª cuerda, ${traste(e.n.f)}`,
    muda: !!e.mu,
  };
}
