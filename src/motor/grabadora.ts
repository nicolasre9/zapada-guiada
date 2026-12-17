/*
 * La grabadora de tomas: mientras graba, junta lo que tocás en el mástil de
 * la pantalla y lo que improvisa la página, y al terminar lo deja como notas
 * de una toma (src/core/tomas). Las posiciones llegan en semicorcheas desde
 * que arrancó la banda (las de la tocada) y se guardan desde el compás en
 * que empezó la grabación.
 */
import {
  MAX_COMPASES,
  SEMICORCHEAS_POR_COMPAS,
  notaDeLaApp,
  ordenarNotas,
  type NotaDeLaApp,
  type NotaToma,
} from "@/core";

/** Lo más que dura una nota tuya (no se sabe cuándo la soltaste). */
export const TOPE_DE_NOTA = 8;

/** Lo que queda de una grabación. */
export interface Grabado {
  /** El compás (desde que arrancó la banda) en que empezó. */
  compas: number;
  compases: number;
  notas: NotaToma[];
}

interface Anotada {
  n: NotaToma;
  /** Una nota tuya: dura hasta la siguiente. */
  abierta: boolean;
}

const LARGO_MAXIMO = MAX_COMPASES * SEMICORCHEAS_POR_COMPAS;

export class Grabadora {
  /** Dónde empezó (semicorchea de la tocada, al principio de un compás), o null. */
  private desde: number | null = null;
  private anotadas: Anotada[] = [];

  get grabando() {
    return this.desde != null;
  }

  /** Empieza a grabar en el compás de la semicorchea st. */
  empezar(st: number) {
    const s = Math.max(0, Math.floor(st));
    this.desde = s - (s % SEMICORCHEAS_POR_COMPAS);
    this.anotadas = [];
  }

  /** Si ya no entra nada más (la toma llegó a su largo máximo). */
  llena(st: number) {
    return this.desde != null && st - this.desde >= LARGO_MAXIMO;
  }

  /** Dónde cae en la toma la semicorchea st, o null si queda afuera. */
  private dondeCae(st: number) {
    if (this.desde == null) return null;
    const b = Math.round(st) - this.desde;
    return b >= 0 && b < LARGO_MAXIMO ? b : null;
  }

  /** Una nota que tocaste en la pantalla, en la semicorchea st (con fracción). */
  tuya(st: number, n: { s: number; f: number; m: number }) {
    const b = this.dondeCae(st);
    if (b == null) return;
    this.anotadas.push({
      n: notaDeLaApp({ d: 1, n, m: n.m, t: "", x: "" }, b, "yo"),
      abierta: true,
    });
  }

  /** Una nota de la página, que empieza en la semicorchea st. */
  deLaPagina(st: number, e: NotaDeLaApp) {
    const b = this.dondeCae(st);
    if (b == null) return;
    this.anotadas.push({ n: notaDeLaApp(e, b, "pagina"), abierta: false });
  }

  /** Deja de grabar sin guardar nada. */
  cancelar() {
    this.desde = null;
    this.anotadas = [];
  }

  /**
   * Deja de grabar en la semicorchea fin (la primera que ya no cuenta).
   * Devuelve las notas, o null si no se grabó ninguna.
   */
  terminar(fin: number): Grabado | null {
    const desde = this.desde;
    const anotadas = this.anotadas;
    this.cancelar();
    if (desde == null) return null;
    const largo = Math.min(LARGO_MAXIMO, Math.max(1, Math.ceil(fin) - desde));

    // por comienzo y cuerda; si dos caen juntas en la misma cuerda, queda la tuya
    const l = anotadas
      .map((a, k) => ({ ...a, k }))
      .sort(
        (a, b) =>
          a.n.b - b.n.b ||
          a.n.s - b.n.s ||
          (a.n.de == "yo" ? 0 : 1) - (b.n.de == "yo" ? 0 : 1) ||
          a.k - b.k,
      )
      .filter(
        (a, i, todas) =>
          !i || a.n.b != todas[i - 1].n.b || a.n.s != todas[i - 1].n.s,
      );

    const notas = l.map(({ n, abierta }, i) => {
      // una nota tuya suena hasta que empieza otra (de cualquier cuerda)
      let d = n.d;
      if (abierta) {
        const otra = l.slice(i + 1).find((x) => x.n.b > n.b);
        d = Math.min(TOPE_DE_NOTA, (otra ? otra.n.b : largo) - n.b);
      }
      // y ninguna pisa a la que sigue en su cuerda, ni pasa del máximo
      const sigue = l.slice(i + 1).find((x) => x.n.s == n.s);
      if (sigue) d = Math.min(d, sigue.n.b - n.b);
      d = Math.max(1, Math.min(d, LARGO_MAXIMO - n.b));
      return { ...n, d };
    });
    if (!notas.length) return null;

    const fin2 = Math.max(...notas.map((n) => n.b + n.d));
    return {
      compas: desde / SEMICORCHEAS_POR_COMPAS,
      compases: Math.ceil(fin2 / SEMICORCHEAS_POR_COMPAS),
      notas: ordenarNotas(notas),
    };
  }
}
