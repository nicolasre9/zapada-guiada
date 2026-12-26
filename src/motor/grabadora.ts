/*
 * La grabadora de tomas: mientras suena la banda en Libre, junta lo que tocás en el mástil de
 * la pantalla y lo que improvisa la página, y al terminar lo deja como notas
 * de una toma (src/core/tomas). Lo que tocás en tu guitarra (el micrófono)
 * entra igual, con los ligados y los bends que se oyeron. Las posiciones llegan en semicorcheas desde
 * que arrancó la banda (las de la tocada) y se guardan desde el compás en
 * que empezó la grabación. Lo que tocás en la cuenta de entrada (semicorcheas
 * negativas) queda en un compás de más al principio, como una anacrusa.
 */
import {
  BEND_COMUN,
  MAX_COMPASES,
  SEMICORCHEAS_POR_COMPAS,
  alturaDe,
  notaDeLaApp,
  type Llegada,
  ordenarNotas,
  type NotaDeLaApp,
  type NotaToma,
  type Toma,
} from "@/core";

/** Lo más que dura una nota tuya (no se sabe cuándo la soltaste). */
export const TOPE_DE_NOTA = 8;

/** Lo que queda de una grabación. */
export interface Grabado {
  /** El compás (desde que arrancó la banda) en que empezó; -1 es la cuenta. */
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

/** Hasta cuántos trastes un ligado se toma como hammer-on o pull-off; más, slide. */
const LIGADO_CORTO = 3;

/**
 * Cómo se llega a la nota n desde la anterior, si el micrófono la oyó ligada
 * (sin púa): en la misma cuerda, hammer-on, pull-off o slide. En otra cuerda
 * no hay ligado posible: va con púa.
 */
export function llegadaDe(
  antes: { s: number; f: number } | undefined,
  n: { s: number; f: number },
  ligada: boolean,
): Llegada {
  if (!ligada || !antes || antes.s != n.s || antes.f == n.f) return "";
  const salto = n.f - antes.f;
  if (Math.abs(salto) > LIGADO_CORTO) return "s";
  return salto > 0 ? "h" : "p";
}

/**
 * La nota con un bend que llega a la altura m (lo que oyó el micrófono), o
 * null si no se puede escribir (más de tres semitonos, o no sube).
 */
export function conBend(n: NotaToma, m: number): NotaToma | null {
  const sube = Math.round(m - alturaDe(n.s, n.f));
  if (sube < 1 || sube > 3) return null;
  const c: NotaToma = { ...n, x: "b" };
  delete c.sube;
  if (sube != BEND_COMUN) c.sube = sube;
  return c;
}

/** La última nota tuya de la lista (la de comienzo más tardío). */
const ultimaTuya = (l: readonly NotaToma[]) =>
  l.reduce<NotaToma | undefined>(
    (x, y) => (y.de == "yo" && (!x || y.b >= x.b) ? y : x),
    undefined,
  );

/**
 * Las notas como quedan en la toma, si se corta en la semicorchea `largo`:
 * en orden, una por cuerda a la vez y con su duración.
 */
function enLimpio(anotadas: readonly Anotada[], largo: number): NotaToma[] {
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
  const proxima = (i: number, f: (n: NotaToma) => boolean) => {
    for (let k = i + 1; k < l.length; k++) if (f(l[k].n)) return l[k].n;
  };
  return l.map(({ n, abierta }, i) => {
    // una nota tuya suena hasta que empieza otra (de cualquier cuerda)
    let d = n.d;
    if (abierta) {
      const otra = proxima(i, (x) => x.b > n.b);
      d = Math.min(TOPE_DE_NOTA, (otra ? otra.b : largo) - n.b);
    }
    // y ninguna pisa a la que sigue en su cuerda, ni pasa del máximo
    const sigue = proxima(i, (x) => x.s == n.s);
    if (sigue) d = Math.min(d, sigue.b - n.b);
    return { ...n, d: Math.max(1, Math.min(d, LARGO_MAXIMO - n.b)) };
  });
}

/** Un silencio más largo que un compás cuenta como uno, al tocar sin la banda. */
const SILENCIO_MAXIMO = SEMICORCHEAS_POR_COMPAS;

/**
 * Suma a una toma una nota tocada con la banda parada, `hueco` semicorcheas
 * después de la última (con fracción), o en un compás nuevo si es null.
 * Devuelve la toma nueva, o null si no entra nada más.
 */
export function sumarSuelta(
  t: Toma,
  n: { s: number; f: number; m: number },
  hueco: number | null,
  ligada = false,
): Toma | null {
  let b = 0;
  if (t.notas.length && hueco == null) b = t.compases * SEMICORCHEAS_POR_COMPAS;
  else if (t.notas.length) {
    const ultima = t.notas.reduce((x, y) => (y.b >= x.b ? y : x));
    const h = Math.min(SILENCIO_MAXIMO, Math.max(0, Math.round(hueco!)));
    // a la vez, solo en cuerdas distintas (un acorde)
    const juntas = !h && t.notas.some((o) => o.b == ultima.b && o.s == n.s);
    b = ultima.b + (juntas ? 1 : h);
  }
  if (b >= LARGO_MAXIMO) return null;
  const llegada = b ? llegadaDe(ultimaTuya(t.notas), n, ligada) : "";
  const nueva: NotaToma = {
    ...notaDeLaApp({ d: 1, n, m: n.m, t: llegada, x: "" }, b, "yo"),
    d: Math.min(TOPE_DE_NOTA, LARGO_MAXIMO - b),
  };
  // como en la guitarra: la nueva corta las tuyas que sonaban y la de su cuerda
  const notas = t.notas.map((o) =>
    o.b < b && o.b + o.d > b && (o.de == "yo" || o.s == n.s)
      ? { ...o, d: b - o.b }
      : o,
  );
  return {
    ...t,
    compases: Math.max(
      t.compases,
      Math.ceil((b + nueva.d) / SEMICORCHEAS_POR_COMPAS),
    ),
    notas: ordenarNotas([...notas, nueva]),
  };
}

/** La toma con un bend hasta m en tu última nota, o null si no se puede. */
export function doblarSuelta(t: Toma, m: number): Toma | null {
  const u = ultimaTuya(t.notas);
  const b = u && conBend(u, m);
  if (!b) return null;
  return { ...t, notas: t.notas.map((o) => (o == u ? b : o)) };
}

export class Grabadora {
  /**
   * Dónde empezó (semicorchea de la tocada, al principio de un compás), o
   * null. Es un compás antes del cero si tocaste en la cuenta de entrada.
   */
  private desde: number | null = null;
  private anotadas: Anotada[] = [];

  get grabando() {
    return this.desde != null;
  }

  /** La semicorchea de la tocada en que empezó (0 si no graba). */
  get inicio() {
    return this.desde ?? 0;
  }

  /** Cuántas notas van: las mismas que quedan al terminar. */
  get cuantas() {
    // si dos caen juntas en la misma cuerda, queda una (ver enLimpio)
    return new Set(this.anotadas.map(({ n }) => n.b * 6 + n.s)).size;
  }

  /**
   * Lo que se tocó hasta ahora, sin dejar de grabar, desde la semicorchea b
   * de la toma (para mostrar lo último sin recorrer todo). `fin` es la
   * primera que todavía no sonó.
   */
  mirar(fin: number, b = 0): NotaToma[] {
    return enLimpio(
      this.anotadas.filter((a) => a.n.b >= b),
      Math.max(1, Math.ceil(fin) - this.inicio),
    );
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

  /** Suma el compás de la cuenta de entrada antes de lo anotado. */
  private sumarEntrada() {
    this.desde = -SEMICORCHEAS_POR_COMPAS;
    for (const a of this.anotadas)
      a.n = { ...a.n, b: a.n.b + SEMICORCHEAS_POR_COMPAS };
  }

  /**
   * Una nota que tocaste (en la pantalla o en tu guitarra), en la semicorchea
   * st (con fracción; negativa en la cuenta de entrada). Dos tuyas seguidas
   * en la misma cuerda no pueden caer juntas: la segunda va a la semicorchea
   * siguiente. `ligada`: el micrófono la oyó sin púa.
   */
  tuya(st: number, n: { s: number; f: number; m: number }, ligada = false) {
    if (this.desde == 0 && Math.round(st) < 0) this.sumarEntrada();
    let b = this.dondeCae(st);
    if (b == null) return;
    const ocupada = (b: number) =>
      this.anotadas.some((a) => a.abierta && a.n.s == n.s && a.n.b == b);
    while (ocupada(b)) b++;
    if (b >= LARGO_MAXIMO) return;
    const antes = ultimaTuya(this.anotadas.map((a) => a.n));
    const t = llegadaDe(antes, n, ligada);
    this.anotadas.push({
      n: notaDeLaApp({ d: 1, n, m: n.m, t, x: "" }, b, "yo"),
      abierta: true,
    });
  }

  /** Tu última nota se estiró con un bend hasta m (lo oyó el micrófono). */
  bend(m: number) {
    const u = ultimaTuya(this.anotadas.map((a) => a.n));
    const a = u && this.anotadas.find((a) => a.n == u);
    const b = a && conBend(a.n, m);
    if (a && b) a.n = b;
  }

  /** Una nota de la página (con las que suenan con ella), en la semicorchea st. */
  deLaPagina(st: number, e: NotaDeLaApp) {
    const b = this.dondeCae(st);
    if (b == null) return;
    const notas = [e, ...(e.j ?? []).map((n) => ({ ...e, n, m: n.m }))];
    for (const x of notas)
      this.anotadas.push({ n: notaDeLaApp(x, b, "pagina"), abierta: false });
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
    const notas = enLimpio(anotadas, largo);
    if (!notas.length) return null;

    const fin2 = Math.max(...notas.map((n) => n.b + n.d));
    return {
      compas: desde / SEMICORCHEAS_POR_COMPAS,
      compases: Math.ceil(fin2 / SEMICORCHEAS_POR_COMPAS),
      notas: ordenarNotas(notas),
    };
  }
}
