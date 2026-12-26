/*
 * El sonido de la app: arrancar el audio, el tempo y los volúmenes, la banda
 * en cada semicorchea (con el riff, si suena), rasguear un compás, tocar una
 * frase sola y los ejemplos (técnicas, tipos de nota, un acorde, una cuerda).
 * Suena con src/audio y src/motor/banda. Portado de la app original.
 */
import { conSwing, hz, type MotorAudio, type Reloj } from "@/audio";
import {
  GENEROS,
  PATRONES,
  type Acorde,
  type GeneroId,
  type Riff,
} from "@/core";

import {
  AL_AIRE,
  intensidadDe,
  type Banda,
  type SonidoGuitarra,
} from "./banda";

/** Lo que el sonido lee del estado de la app. */
export interface EstadoSonido {
  mode: string;
  bpm: number;
  vol: Parameters<MotorAudio["volumenes"]>[0];
  snd: "auto" | SonidoGuitarra;
  int: number;
  tec: { v?: number | boolean };
  /** En Riff: la banda te deja el riff a vos. */
  call?: number;
  riff: Riff | null;
  /** El riff de la canción (como se guarda). */
  song: { g: GeneroId; p?: string | null; rf?: unknown };
  /** En Libre: en vez de la banda, solo el clic del metrónomo. */
  clic?: boolean;
}

/**
 * Una nota que suena sola: de una frase (con su llegada `t` y técnica `x`) o
 * de un riff (`rf`; muda, apagada con la palma o en quintas).
 */
export interface NotaQueSuena {
  b: number;
  d: number;
  m: number;
  n: { m: number };
  t: string;
  x: string;
  rf?: number | boolean;
  mu?: number | boolean;
  pm?: number | boolean;
  pc?: number | boolean;
  q5?: number;
  /** Que la técnica se puede tocar (lo marca el generador). */
  ok?: number;
  /** Las que suenan con ella, en otras cuerdas. */
  j?: readonly { m: number }[];
}

/** El volumen de cada cuerda cuando suenan n juntas: parejo con una sola. */
export const volumenDeJuntas = (n: number) => 0.9 / Math.sqrt(Math.max(1, n));
/** Cuánto tarda la púa en pasar de una cuerda a la siguiente, en segundos. */
const PUA = 0.006;

export type MotorDeLaApp = Pick<
  MotorAudio,
  | "iniciar"
  | "ctx"
  | "bus"
  | "acustica"
  | "tempo"
  | "volumenes"
  | "cuerda"
  | "ligada"
  | "oscilador"
  | "colchon"
  | "callar"
  | "tieneMuestras"
>;

export interface DependenciasSonido {
  estado: () => EstadoSonido;
  motor: MotorDeLaApp;
  banda: Pick<Banda, "paso" | "rasguear" | "golpeDeMano" | "bus" | "clic">;
  reloj: Pick<Reloj, "tempo">;
  /** El acorde de cada compás de la ventana y cómo lo toca la guitarra. */
  acorde: (b: number) => Acorde;
  trastes: (b: number) => readonly number[];
  /** Cómo toca la guitarra el compás i de la canción. */
  trastesDelCompas: (i: number) => readonly number[];
  /** En el solo: la sección de la vuelta R (intensidad y redoble). */
  seccion: (R: number) => { I: number; f?: number | boolean } | null;
  /** Arma dos compases de un riff (desde el compás h). */
  armarRiff: (rf: Riff, h: number) => readonly NotaQueSuena[];
  /** Si la banda está tocando. */
  corriendo: () => boolean;
  /** Suena (o deja de sonar, null) una nota de una frase que toca sola. */
  alSonarSola: (e: NotaQueSuena | null) => void;
  /** Se cortó lo que sonaba solo. */
  alCallar: () => void;
}

/** Dos notas en la 3ª cuerda (Do y Re): con ellas se muestra cada técnica. */
const DO = { s: 3, f: 5, m: 60 };
const RE = { s: 3, f: 7, m: 62 };
const E = (
  b: number,
  d: number,
  n: { s: number; f: number; m: number },
  t = "",
  x = "",
  m = n.m,
): NotaQueSuena => ({ b, d, n, t, x, m, ok: 1 });

/** Las notas de cada técnica: sin y con la técnica (los textos, en la Ayuda). */
export const EJEMPLOS_DE_TECNICAS: Record<
  "h" | "p" | "s" | "b" | "v",
  [NotaQueSuena[], NotaQueSuena[]]
> = {
  h: [
    [E(0, 4, DO), E(4, 7, RE)],
    [E(0, 4, DO), E(4, 7, RE, "h")],
  ],
  p: [
    [E(0, 4, RE), E(4, 7, DO)],
    [E(0, 4, RE), E(4, 7, DO, "p")],
  ],
  s: [
    [E(0, 4, DO), E(4, 7, RE)],
    [E(0, 4, DO), E(4, 7, RE, "s")],
  ],
  b: [[E(0, 8, RE)], [E(0, 11, RE, "", "b", 64)]],
  v: [[E(0, 8, RE)], [E(0, 12, RE, "", "v")]],
};

export class SonidoDeLaApp {
  /** El contexto de audio, después de iniciar(). */
  ctx: AudioContext | undefined;
  /** El riff que toca la banda: se arma de a dos compases. */
  private riff: readonly NotaQueSuena[] = [];
  /** Lo programado de lo que suena solo (para cortarlo). */
  private esperas: ReturnType<typeof setTimeout>[] = [];

  constructor(private d: DependenciasSonido) {}

  private get bus() {
    return this.d.motor.bus;
  }

  private get ahora() {
    return this.ctx!.currentTime;
  }

  /** Arranca el audio (desde un gesto); la primera vez, tempo y volúmenes. */
  iniciar() {
    const nuevo = !this.ctx;
    this.d.motor.iniciar();
    this.ctx = this.d.motor.ctx;
    if (nuevo) {
      this.sincronizar();
      this.volumenes();
    }
  }

  /** El tempo, y si los acordes limpios van con nylon (balada y ambiental). */
  sincronizar() {
    if (!this.ctx) return;
    const S = this.d.estado();
    this.d.motor.tempo(S.bpm);
    this.d.reloj.tempo(S.bpm);
    this.d.motor.acustica = ["balada", "ambiental"].includes(S.song.g);
  }

  volumenes() {
    if (this.ctx) this.d.motor.volumenes(this.d.estado().vol);
  }

  /** En blues las corcheas van con balanceo: la segunda llega tarde. */
  swing(b: number) {
    return GENEROS[this.d.estado().song.g].sw ? conSwing(b) : b;
  }

  /** Notas ligadas: una sola púa para todo el ligado, con bends y vibrato. */
  ligada(
    l: readonly NotaQueSuena[],
    k: number,
    t: number,
    sp: number,
    to: Parameters<MotorAudio["ligada"]>[6] = this.bus.li,
  ) {
    const W = (b: number) => this.swing(b);
    const vib = !!this.d.estado().tec.v;
    const j = l[k].j;
    if (!j?.length) {
      this.d.motor.ligada(l, k, t, sp, W, vib, to);
      return;
    }
    // la púa baja de la cuerda más grave a la de la melodía
    const e = l[k];
    const v = volumenDeJuntas(j.length + 1);
    const cuerdas = [...j.map((n) => n.m).sort((a, b) => a - b), e.n.m];
    cuerdas.forEach((m, i) =>
      this.d.motor.ligada(
        [{ ...e, n: { m }, m }],
        0,
        t + i * PUA,
        sp,
        W,
        vib,
        to,
        v,
      ),
    );
  }

  /** La guitarra solista. */
  private solista(m: number, t: number, d: number) {
    this.d.motor.cuerda(m, t, d, 0.9, this.bus.li, 16, 0.6, d > 0.5);
  }

  private patron() {
    const S = this.d.estado();
    return S.song.p || PATRONES[GENEROS[S.song.g].p];
  }

  /** El sonido de la guitarra de acompañamiento (en automático, el del género). */
  timbre(): SonidoGuitarra {
    const S = this.d.estado();
    return S.snd == "auto" ? (GENEROS[S.song.g].snd as SonidoGuitarra) : S.snd;
  }

  /** Un casillero del patrón de la mano derecha sobre el compás b de la ventana. */
  golpeDeMano(b: number, i: number, t: number, sp: number) {
    const S = this.d.estado();
    this.d.banda.golpeDeMano(
      this.patron(),
      i,
      t,
      sp,
      this.d.trastes(b),
      this.d.acorde(b),
      GENEROS[S.song.g],
      this.timbre(),
    );
  }

  /** Una nota de un riff (las muertas y las del ligado no suenan solas). */
  notaDelRiff(l: readonly NotaQueSuena[], k: number, t: number, sp: number) {
    const e = l[k];
    const to = this.d.banda.bus(this.timbre());
    if (e.mu || e.t) return;
    const cuerda = this.d.motor.cuerda.bind(this.d.motor);
    if (e.pc) {
      const d = (this.swing(e.b + e.d) - this.swing(e.b)) * sp * 0.96;
      const v = to == this.bus.hv ? 0.42 : 0.34;
      [0, e.q5!, 12].forEach((x, j) =>
        cuerda(e.m + x, t + j * 0.004, d, v, to, 7, 0.55),
      );
      return;
    }
    if (e.pm) {
      cuerda(e.m, t, Math.min(0.11, e.d * sp * 0.8), 0.8, to, 0.28, 0.4);
      return;
    }
    this.ligada(l, k, t, sp, to);
  }

  /** La banda en la semicorchea st de la tocada (y el riff, si suena). */
  paso(st: number, t: number, sp: number) {
    const S = this.d.estado();
    if (S.mode == "libre" && S.clic) {
      if (!(st & 3)) this.d.banda.clic(t, !(st & 15));
      return;
    }
    const b = (st >> 4) & 3;
    const R = st >> 6;
    const X = S.mode == "solo" ? this.d.seccion(R) : null;
    const riff = S.mode == "riff" || (!!S.song.rf && S.mode != "base");
    if (riff) {
      const rf = (S.mode == "riff" ? S.riff : S.song.rf) as Riff;
      if (!(st & 31) || !this.riff.length)
        this.riff = this.d.armarRiff(rf, ((st >> 5) & 1) * 2);
      if (S.mode != "riff" || !S.call) {
        const l = this.riff;
        l.forEach((e, k) => {
          if (Math.floor(e.b + 0.001) == (st & 31))
            this.notaDelRiff(
              l,
              k,
              t + (this.swing(e.b) - this.swing(st & 31)) * sp,
              sp,
            );
        });
      }
    }
    this.d.banda.paso({
      i: st & 15,
      b,
      t,
      sp,
      acorde: this.d.acorde(b),
      trastes: this.d.trastes(b),
      genero: GENEROS[S.song.g],
      patron: this.patron(),
      intensidad: intensidadDe(S.int, R, X),
      redoble: !!X?.f,
      mano: !riff,
      sonido: this.timbre(),
    });
  }

  /**
   * La banda en la semicorchea k de una toma, con la canción con que se grabó
   * (su género y su patrón; el riff de la canción no suena, la mano sí).
   */
  pasoDeToma(o: {
    k: number;
    t: number;
    sp: number;
    cancion: { g: GeneroId; p?: string | null };
    acorde: Acorde;
    trastes: readonly number[];
  }) {
    const S = this.d.estado();
    const g = GENEROS[o.cancion.g];
    this.d.banda.paso({
      i: o.k & 15,
      b: (o.k >> 4) & 3,
      t: o.t,
      sp: o.sp,
      acorde: o.acorde,
      trastes: o.trastes,
      genero: g,
      patron: o.cancion.p || PATRONES[g.p],
      intensidad: intensidadDe(S.int, o.k >> 6),
      redoble: false,
      mano: true,
      sonido: S.snd == "auto" ? (g.snd as SonidoGuitarra) : S.snd,
    });
  }

  /**
   * Una púa de una toma: muda, con la palma o con sus notas ligadas. W es el
   * balanceo del género de la toma.
   */
  punteo(
    l: readonly NotaQueSuena[],
    t: number,
    sp: number,
    W: (b: number) => number,
    /** Cuántas púas empiezan con ésta (un acorde o una doble cuerda). */
    juntas = 1,
  ) {
    const e = l[0];
    if (!e) return;
    const cuerda = this.d.motor.cuerda.bind(this.d.motor);
    if (e.mu) {
      cuerda(e.n.m, t, 0.04, 0.5, this.bus.li, 0.28, 0.4);
      return;
    }
    if (e.pm && l.length == 1) {
      cuerda(
        e.m,
        t,
        Math.min(0.11, e.d * sp * 0.8),
        0.8,
        this.bus.li,
        0.28,
        0.4,
      );
      return;
    }
    const vib = !!this.d.estado().tec.v;
    if (juntas > 1)
      this.d.motor.ligada(
        l,
        0,
        t,
        sp,
        W,
        vib,
        this.bus.li,
        volumenDeJuntas(juntas),
      );
    else this.d.motor.ligada(l, 0, t, sp, W, vib, this.bus.li);
  }

  /** Al parar o cambiar el riff: se arma de nuevo cuando vuelva a sonar. */
  olvidarRiff() {
    this.riff = [];
  }

  /** Rasguea el compás i de la canción (con la banda parada). */
  rasguear(i: number) {
    this.iniciar();
    if (this.d.corriendo()) return;
    this.d.banda.rasguear(
      this.d.trastesDelCompas(i),
      this.ahora + 0.03,
      this.timbre(),
    );
  }

  /**
   * Los primeros acordes de otra canción, rasgueados a su tempo (dos tiempos
   * cada uno), para escucharla antes de elegirla. Con la banda parada.
   */
  adelanto(
    trastes: readonly (readonly number[])[],
    bpm: number,
    sonido: SonidoGuitarra,
  ) {
    this.iniciar();
    if (this.d.corriendo()) return;
    this.callar();
    const paso = 120 / bpm;
    const t = this.ahora + 0.03;
    trastes.forEach((f, i) => this.d.banda.rasguear(f, t + i * paso, sonido));
  }

  /** Corta lo que suena solo (y todo lo programado en el motor). */
  callar() {
    this.esperas.forEach(clearTimeout);
    this.esperas = [];
    this.d.motor.callar();
    this.d.alCallar();
  }

  /** Toca una frase sola, a `sp` segundos por semicorchea, dentro de `at` segundos. */
  tocarSola(l: readonly NotaQueSuena[], sp: number, at = 0) {
    const t = this.ahora + 0.06 + at;
    l.forEach((e, k) => {
      if (!e.t) {
        if (e.rf) this.notaDelRiff(l, k, t + this.swing(e.b) * sp, sp);
        else this.ligada(l, k, t + this.swing(e.b) * sp, sp);
      }
      this.esperas.push(
        setTimeout(
          () => this.d.alSonarSola(e),
          (at + 0.06 + this.swing(e.b) * sp) * 1000,
        ),
      );
    });
    const z = l[l.length - 1];
    if (!z) return;
    this.esperas.push(
      setTimeout(
        () => this.d.alSonarSola(null),
        (at + (z.b + z.d) * sp) * 1000,
      ),
    );
  }

  /** Una técnica: primero sin y después con ella. */
  ejemploDeTecnica(k: keyof typeof EJEMPLOS_DE_TECNICAS) {
    this.iniciar();
    this.callar();
    const [sin, con] = EJEMPLOS_DE_TECNICAS[k];
    const z = sin[sin.length - 1];
    const sp = 0.14;
    this.tocarSola(sin, sp);
    this.tocarSola(con, sp, (z.b + z.d) * sp + 0.7);
  }

  /**
   * Un tipo de nota sobre el acorde c: con la banda parada, primero el acorde.
   * La tensión resuelve un semitono abajo.
   */
  ejemploDeTipo(m: number, c: Acorde, tension: boolean) {
    const t = this.ahora + 0.02;
    const corriendo = this.d.corriendo();
    if (!corriendo) {
      this.d.motor.colchon(c.p, t, 2.6);
      const f = hz(c.b + 12);
      this.d.motor.oscilador(
        "triangle",
        f,
        f,
        t,
        2.6,
        0.4,
        this.bus.b,
        400,
        0.03,
      );
    }
    this.solista(m, t + (corriendo ? 0 : 0.5), tension ? 1.1 : 2);
    if (tension) this.solista(m - 1, t + (corriendo ? 1.1 : 1.6), 1.6);
  }

  /**
   * Una frase corta sobre el acorde (la misión de la primera visita): la
   * última nota más larga. Devuelve en cuántos segundos empieza cada nota.
   */
  ejemploDeFrase(ms: readonly number[], c: Acorde) {
    const t = this.ahora + 0.02;
    const corriendo = this.d.corriendo();
    const desde = corriendo ? 0 : 0.5;
    if (!corriendo) this.d.motor.colchon(c.p, t, 1 + ms.length * 0.55 + 1.6);
    return ms.map((m, i) => {
      const d = desde + i * 0.55;
      this.solista(m, t + d, i == ms.length - 1 ? 1.8 : 0.6);
      return d + 0.02;
    });
  }

  /** Un acorde con sus cuerdas una por una (al tocar un compás de arriba). */
  arpegio(c: Acorde, trastes: readonly number[]) {
    this.iniciar();
    const t = this.ahora + 0.02;
    this.d.motor.colchon(c.p, t, 2.4);
    trastes
      .map((f, x) => (f < 0 ? 0 : AL_AIRE[x] + f))
      .filter(Boolean)
      .forEach((m, i) =>
        this.d.motor.cuerda(m, t + i * 0.14, 2, 0.5, this.bus.ci, 5, 0.5),
      );
  }

  /** Una cuerda al aire (en el afinador; larga si no se puede escuchar). */
  cuerdaAlAire(m: number, larga: boolean) {
    this.iniciar();
    this.d.motor.cuerda(
      m,
      this.ahora + 0.02,
      larga ? 4 : 2.2,
      0.8,
      this.bus.ci,
      14,
      0.5,
    );
  }

  /**
   * Una nota tocada en el mástil, con la guitarra grabada y sin vibrato.
   * Mientras cargan las muestras no suena (el respaldo sintetizado no convencía).
   */
  notaDelMastil(m: number) {
    if (!this.d.motor.tieneMuestras("electrica")) return;
    this.d.motor.cuerda(
      m,
      this.ahora + 0.005,
      this.d.corriendo() ? 0.9 : 1.6,
      0.9,
      this.bus.li,
      16,
      0.6,
      false,
    );
  }
}
