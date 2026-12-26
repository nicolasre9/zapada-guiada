/*
 * La tocada: lo que pasa mientras la banda suena. El reloj (src/audio) llama
 * a `programar` en cada semicorchea, un poco antes de que suene; acá se
 * decide qué suena (la frase de la página, la improvisación, la banda) y se
 * anota en una cola lo que hay que mostrar cuando efectivamente suene.
 * `avanzar`, en cada cuadro de la pantalla, saca de la cola lo que ya sonó.
 * Portado de la app original.
 */
import {
  VUELTAS_POR_SECCION,
  iv,
  unaPorCuerda,
  type Acorde,
  type Evento,
  type EventoRiff,
  type Generador,
  type NotaMastil,
  type SECCIONES_SOLO,
} from "@/core";

import type {
  Improvisador,
  NotaImprovisada,
  TecnicasPermitidas,
} from "./improvisacion";
import type { Rondas, Vuelta } from "./rondas";
import {
  INTERVALOS,
  consignaDeRespuesta,
  notasEnOrden,
  textoDelCierre,
} from "./textos";

/** Lo que la tocada lee del estado de la app (en vivo). */
export interface EstadoTocada {
  mode: string;
  bpm: number;
  /** Duración del solo: 0 corto, 1 largo. */
  len: number;
  /** En Solo: "yo" (toco yo), "turno" (nos turnamos) o "ej" (ejemplo). */
  who?: string;
  /** En Frases: la página también toca la respuesta. */
  demo?: boolean | number;
  tec: TecnicasPermitidas;
}

/** Una nota de la frase o del riff que suena. */
export type NotaDeLaFrase = Evento | EventoRiff;

/** Una nota de la improvisación de la página, ya con su hora. */
export interface NotaImprovisadaEnCola {
  tipo: "nota";
  t: number;
  /** Hasta cuándo se la muestra. */
  end: number;
  t2: 1;
  b: number;
  d: number;
  n: NotaMastil;
  m: number;
  x: string;
  /** Cómo se llega (hammer-on, pull-off, slide). */
  k: string;
  /** Las que suenan con ella, en otras cuerdas. */
  j?: NotaMastil[];
}

/** Una semicorchea, cuando suena. */
export interface Marca {
  tipo: "paso";
  t: number;
  s: number;
  /** Duración de la semicorchea. */
  sp: number;
}

export type EventoDeCola =
  | Marca
  | NotaImprovisadaEnCola
  | { tipo: "cuenta"; t: number; c: number }
  | { tipo: "fin"; t: number };

/** La nota que se ve sonando: de la frase o de la improvisación. */
export type NotaSonando = NotaDeLaFrase | NotaImprovisadaEnCola;

/** Una nota tuya, mientras suena la banda: dónde cayó en la vuelta y cuál fue. */
export interface NotaGrabada {
  o: number;
  m: number;
  k: string;
}

/** Qué ve quien toca: la pregunta y la respuesta de la página. */
export const vePregunta = (S: EstadoTocada) =>
  S.mode == "preg" || S.mode == "riff" || (S.mode == "solo" && S.who != "yo");
export const veRespuesta = (S: EstadoTocada) =>
  S.mode == "riff"
    ? true
    : S.mode == "preg"
      ? !!S.demo
      : S.mode == "solo" && S.who == "ej";

/** Las notas de la vuelta p que suenan en la semicorchea o (0 a 63). */
export function parteDe(
  S: EstadoTocada,
  p: Vuelta | undefined,
  o: number,
): NotaDeLaFrase[] {
  if (!p?.call || !vePregunta(S)) return [];
  return o < 32 ? p.call : veRespuesta(S) ? p.ans! : [];
}

/** Cuántas semicorcheas dura el solo entero. */
export const duracionDelSolo = (len: number) =>
  VUELTAS_POR_SECCION[len].reduce((a: number, b: number) => a + b, 0) * 64;

export interface Dependencias {
  estado: () => EstadoTocada;
  g: Generador;
  rondas: Rondas;
  improvisador: Improvisador;
  /** El acorde del compás b (0 a 3) de la ventana. */
  acorde: (b: number) => Acorde;
  /** Las notas del mapa sobre un acorde. */
  mapa: (c: Acorde) => NotaMastil[];
  /** Corre una semicorchea si va con balanceo (blues). */
  swing: (b: number) => number;
  /** Toca la nota k de una frase ligada. */
  ligar: (l: NotaDeLaFrase[], k: number, t: number, sp: number) => void;
  /** Las notas que se le suman a una improvisada (casi siempre, ninguna). */
  juntas?: (n: NotaMastil, d: number, c: Acorde) => NotaMastil[];
  /** La banda en la semicorchea st. */
  banda: (st: number, t: number, sp: number) => void;
  /** El acorde final del solo. */
  final: (t: number) => void;
  /** Cada nota que improvisa la página, con la semicorchea en que empieza. */
  anotar?: (st: number, e: NotaImprovisada) => void;
}

export class Tocada {
  corriendo = false;
  /** La próxima semicorchea a programar. */
  st = 0;
  /** Cuándo termina el solo (con el acorde final sonando). */
  fin: number | null = null;
  cola: EventoDeCola[] = [];
  /** La última semicorchea que sonó. */
  marca: Marca | null = null;
  /** A qué hora termina la cuenta de entrada y cuánto dura una semicorchea. */
  private entrada: { t: number; sp: number } | null = null;
  /** Dónde está: compás de la ventana, vuelta y semicorchea del compás. */
  actual = { b: 0, R: -1, i: 0 };
  /** Tus notas en esta vuelta. */
  grabadas: NotaGrabada[] = [];
  /** La nota de la página que se ve sonando. */
  sonando: NotaSonando | null = null;
  /** Si la página improvisa (en Libre). */
  improvisa = false;

  constructor(private d: Dependencias) {}

  empezar() {
    this.d.improvisador.reiniciar();
    this.fin = null;
    this.corriendo = true;
    this.st = 0;
    this.d.rondas.empezar();
    this.cola = [];
    this.marca = null;
    this.entrada = null;
    this.grabadas = [];
  }

  parar() {
    this.corriendo = false;
    this.fin = null;
    this.marca = null;
    this.entrada = null;
    this.sonando = null;
    this.grabadas = [];
    this.actual = { b: 0, R: -1, i: 0 };
  }

  /** Cada negra de la cuenta de entrada (n: 4, 3, 2, 1). */
  cuenta(n: number, t: number) {
    const sp = 15 / this.d.estado().bpm;
    this.entrada = { t: t + n * 4 * sp, sp };
    this.cola.push({ tipo: "cuenta", t, c: 5 - n });
  }

  /** Programa la semicorchea que suena en nt. */
  programar(nt: number) {
    const d = this.d;
    const S = d.estado();
    if (!this.corriendo || this.fin != null) return;
    const sp = 15 / S.bpm;
    const st = this.st;
    if (
      S.mode == "solo" &&
      !d.rondas.practicando &&
      st >= duracionDelSolo(S.len)
    ) {
      d.final(nt);
      this.fin = nt + 5.5;
      this.cola.push({ tipo: "fin", t: nt });
      return;
    }
    if (!(st & 63)) d.rondas.preparar(st >> 6);
    const p = d.rondas.vueltas[st >> 6];
    const o = st & 63;
    const ts = nt + (d.swing(st) - st) * sp;
    const bo0 = d.g.bo;
    d.g.bo = p.bo;
    if (S.mode == "libre" && this.improvisa) this.improvisar(st, ts, sp);
    if (S.mode != "riff") {
      const l = parteDe(S, p, o);
      const k = l.findIndex((e) => Math.floor(e.b + 0.001) == (o & 31));
      if (k >= 0 && !l[k].t)
        d.ligar(l, k, nt + (d.swing(l[k].b) - (o & 31)) * sp, sp);
    }
    d.banda(st, ts, sp);
    d.g.bo = bo0;
    this.cola.push({ tipo: "paso", t: ts, s: st, sp });
    this.st++;
  }

  /** "Que improvise la página": suena y se anota para mostrar. */
  private improvisar(st: number, t: number, sp: number) {
    const d = this.d;
    const b0 = st & 3;
    const c = d.acorde((st >> 4) & 3);
    const l = d.improvisador.paso(st, c, d.mapa(c), d.estado().tec);
    if (!l) return;
    // las ligadas van solas
    const j = l.length == 1 ? d.juntas?.(l[0].n, l[0].d, c) : null;
    if (j?.length) l[0].j = j;
    d.ligar(l as never, 0, t, sp);
    for (const e of l) {
      const x: NotaImprovisadaEnCola = {
        ...e,
        tipo: "nota",
        t2: 1,
        end: t + (d.swing(e.b + Math.min(e.d, 5)) - d.swing(b0)) * sp,
        t: t + (d.swing(e.b) - d.swing(b0)) * sp,
        x: e.x,
        k: e.t,
      };
      this.cola.push(x);
      // e.b cuenta desde la negra de st
      d.anotar?.(st - b0 + e.b, e);
    }
    this.cola.sort((a, b) => a.t - b.t);
  }

  /** Saca de la cola lo que ya sonó (ahora: la hora que se oye). */
  *sonado(ahora: number): Generator<EventoDeCola> {
    while (this.cola[0] && this.cola[0].t <= ahora) yield this.cola.shift()!;
  }

  /** Por dónde va la vuelta, con fracción (0 a 64), o null si no arrancó. */
  progreso(ahora: number): number | null {
    const m = this.marca;
    if (!m) return null;
    return (m.s & 63) + Math.min(1, Math.max(0, (ahora - m.t) / m.sp));
  }

  /**
   * En qué semicorchea de la vuelta cayó una nota tuya tocada en `ahora`.
   * Al micrófono le descuenta lo que tarda en reconocerla.
   */
  dondeCae(ahora: number, mic: boolean): number {
    const m = this.marca!;
    return Math.max(
      0,
      (m.s & 63) +
        Math.min(1, Math.max(0, (ahora - m.t) / m.sp)) -
        (mic ? 0.09 / m.sp : 0),
    );
  }

  /**
   * En qué semicorchea desde que arrancó la banda (con fracción) cayó una
   * nota tuya tocada en `ahora`. En la cuenta de entrada es negativa: de -16
   * (también antes del primer golpe) a 0. Null si la banda está parada.
   */
  semicorcheaDe(ahora: number, mic: boolean): number | null {
    const m = this.marca;
    if (!m) {
      if (!this.corriendo) return null;
      const e = this.entrada;
      if (!e) return -16;
      const st = (ahora - e.t) / e.sp - (mic ? 0.09 / e.sp : 0);
      return Math.max(-16, Math.min(0, st));
    }
    return (
      m.s +
      Math.min(1, Math.max(0, (ahora - m.t) / m.sp)) -
      (mic ? 0.09 / m.sp : 0)
    );
  }

  /**
   * Al sonar la semicorchea s: actualiza dónde está y qué nota de la página
   * se ve sonando. Devuelve si empezó una vuelta o un compás.
   */
  alSonar(s: number) {
    const R = s >> 6;
    const o = s & 63;
    const b = o >> 4;
    const i = o & 15;
    const nuevaVuelta = R != this.actual.R;
    const nuevoCompas = b != this.actual.b || nuevaVuelta;
    const p = this.d.rondas.vueltas[R];
    this.actual = { b, R, i };
    const antes = this.sonando;
    const k = (o & 31) + 0.5;
    this.sonando =
      parteDe(this.d.estado(), p, o).find((e) => e.b <= k && k < e.b + e.d) ||
      (antes && "t2" in antes && this.marca!.t < antes.end - 0.02
        ? antes
        : null);
    return { R, o, b, i, nuevaVuelta, nuevoCompas, p, antes };
  }
}

type Seccion = (typeof SECCIONES_SOLO)[number];

/** Un acorde con su nombre en cifrado (Am, Fmaj7...). */
export type AcordeConNombre = Acorde & { readonly n: string };

/** Un aviso para la pantalla: título y texto. */
export interface Aviso {
  titulo: string;
  texto: string;
}

export interface DatosDelPaso {
  estado: EstadoTocada;
  R: number;
  o: number;
  nuevaVuelta: boolean;
  vuelta: Vuelta;
  anterior: Vuelta | undefined;
  /** En Solo, la vuelta que sigue (si hay). */
  siguiente: Vuelta | undefined | false | null;
  practicando: boolean;
  /** Tus notas de la vuelta que terminó. */
  grabadas: readonly NotaGrabada[];
  secciones: readonly Seccion[];
  /** Nombre de la tónica (para "Buscá La"). */
  tonica: string;
  /** El acorde del compás b (0 a 3) de la ventana que suena. */
  acorde: (b: number) => AcordeConNombre;
  /** El mismo, en la ventana de la vuelta que terminó. */
  acordeAnterior: (b: number) => AcordeConNombre;
  nombres: readonly string[];
}

/** Qué dice la pantalla en la semicorchea que suena; el último manda. */
export function avisosDelPaso(d: DatosDelPaso): Aviso[] {
  const S = d.estado;
  const p = d.vuelta;
  const { o, nuevaVuelta: nr } = d;
  const out: Aviso[] = [];
  const decir = (titulo: string, texto: string) => out.push({ titulo, texto });

  // en Frases, cómo te fue en la vuelta que terminó
  let fb = "";
  if (nr) {
    const rec = d.grabadas;
    if (S.mode == "preg" && rec.length) {
      const z = rec[rec.length - 1];
      const c = d.acordeAnterior(z.o >> 4);
      fb = textoDelCierre(z.m, c, c.n, d.nombres);
    }
    const p0 = d.anterior;
    if (S.mode == "preg" && p0?.k == 0 && rec.length > 1 && !S.demo)
      fb = notasEnOrden(
        // de una doble cuerda vale cualquiera: el micrófono oye una por vez
        (p0.call as Evento[]).map((e) => unaPorCuerda(e).map((n) => n.m)),
        rec.map((e) => e.m),
      );
  }

  if (S.mode == "solo") {
    const z = d.secciones[p.sec!];
    const T = z.t[p.j! % z.t.length].replace("{T}", d.tonica);
    const nx = d.siguiente;
    // por turnos, la etiqueta de la fase dice si escuchás o te toca
    if (nr || (S.who == "turno" && o == 32)) decir(z.n, T);
    if (o == 48 && !d.practicando && nx && nx.sec != p.sec)
      decir("En un compás: " + d.secciones[nx.sec!].n, d.secciones[nx.sec!].pr);
    if (o == 48 && !d.practicando && !nx)
      decir(
        "Último compás",
        `Buscá ${d.tonica} y dejala sonar hasta el acorde final.`,
      );
  }
  if (S.mode == "preg" && p.call) {
    if (nr) decir("Fijate en la nota final", fb);
    if (o == 32 || (nr && o > 32)) {
      const z = p.ans![p.ans!.length - 1];
      const c = d.acorde(2 + (z.b >> 4));
      const w = `${d.nombres[z.m % 12]}, ${INTERVALOS[iv(z.m, c)]} de ${c.n}`;
      const x = consignaDeRespuesta(p.k!, !!S.demo, w);
      decir(x.titulo, x.texto);
    }
  }
  if (S.mode == "libre" && nr && p.con && d.anterior?.con !== p.con)
    decir(p.con[0], p.con[1]);
  return out;
}
