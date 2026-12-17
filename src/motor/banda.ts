/*
 * La banda: en cada semicorchea, el colchón, la guitarra de acompañamiento
 * (el patrón de la mano derecha), el bajo y la batería, según el género y la
 * intensidad. También el rasgueo de un acorde suelto, la cuenta de entrada y
 * el acorde final. Portado de la app original; suena con src/audio.
 */
import { conSwing, fantasma, hz, matiz, type MotorAudio } from "@/audio";
import { cuerdasDelGolpe, type Acorde, type Genero } from "@/core";

/** Lo que la banda usa del motor de audio. */
export type Instrumentos = Pick<
  MotorAudio,
  "bus" | "cuerda" | "oscilador" | "ruido" | "colchon" | "golpe" | "bajo"
>;

export type SonidoGuitarra = "limpia" | "crunch" | "pesada";

/** Altura MIDI de cada cuerda al aire, de 6ª a 1ª. */
export const AL_AIRE = [40, 45, 50, 55, 59, 64];

/** Golpes que suenan hasta el próximo golpe (los demás, hasta la próxima nota). */
const RASGUEOS = "RXKOMQZ";

/** Qué nota del acorde toca el bajo: r fundamental, 3, 5, 7 y 8 (octava). */
const NOTA_DEL_BAJO: Record<string, (c: Acorde) => number> = {
  r: () => 0,
  3: (c) => c.te,
  5: (c) => c.fi,
  7: () => 10,
  8: () => 12,
};

/**
 * Cuánto toca la banda (0 suave: sin bajo ni batería; 1 normal; 2 todo).
 * En el solo manda la sección; el ajuste 3 ("crece") sube cada dos vueltas.
 */
export function intensidadDe(
  ajuste: number,
  ronda: number,
  seccion?: { I: number } | null,
) {
  if (seccion) return seccion.I;
  return ajuste == 3 ? Math.min(2, (ronda % 6) >> 1) : ajuste;
}

/** Lo que necesita la banda para tocar una semicorchea. */
export interface PasoBanda {
  /** Semicorchea del compás (0 a 15) y compás de la vuelta (0 a 3). */
  i: number;
  b: number;
  /** Cuándo suena (s, en el reloj del audio) y cuánto dura una semicorchea. */
  t: number;
  sp: number;
  acorde: Acorde;
  /** La forma del acorde que toca la guitarra de acompañamiento. */
  trastes: readonly number[];
  genero: Genero;
  /** Patrón de la mano derecha. */
  patron: string;
  intensidad: number;
  /** Si en el último compás va un redoble (en el solo, por la sección). */
  redoble: boolean;
  /** Si la guitarra de acompañamiento toca el patrón (no, si suena un riff). */
  mano: boolean;
  sonido: SonidoGuitarra;
}

export class Banda {
  constructor(
    private m: Instrumentos,
    /** Número al azar en [0, 1): para humanizar la batería. */
    private azar: () => number = () => Math.random(),
  ) {}

  /** El bus de la guitarra de acompañamiento según su sonido. */
  bus(s: SonidoGuitarra) {
    const b = this.m.bus;
    return { limpia: b.ci, crunch: b.cr, pesada: b.hv }[s];
  }

  /** Un golpe de la batería grabada; si todavía no cargó, el sintetizado. */
  private pieza(
    p: Parameters<Instrumentos["golpe"]>[0],
    t: number,
    v: number,
    sint: () => void,
  ) {
    if (!this.m.golpe(p, t, v)) sint();
  }

  /** Un casillero del patrón de la mano derecha. */
  golpeDeMano(
    patron: string,
    i: number,
    t: number,
    sp: number,
    trastes: readonly number[],
    c: Acorde,
    genero: Genero,
    sonido: SonidoGuitarra,
  ) {
    const k = patron[i];
    if (k == ".") return;
    const W = (b: number) => (genero.sw ? conSwing(b) : b);
    // dura hasta el próximo golpe; las notas sueltas, hasta el próximo rasgueo
    let j = i + 1;
    while (j < 16 && patron[j] == ".") j++;
    if (!RASGUEOS.includes(k)) {
      j = i + 1;
      while (j < 16 && !RASGUEOS.includes(patron[j])) j++;
    }
    const d = (W(j) - W(i)) * sp * 0.98;
    const to = this.bus(sonido);
    const hv = to == this.m.bus.hv ? 0.8 : 1;
    const up = i % 2;
    const str = this.m.cuerda.bind(this.m);
    cuerdasDelGolpe(k, i, trastes, c).forEach(([x, f], n) => {
      const m = AL_AIRE[x] + f;
      if (k == "R")
        str(
          m,
          t + n * (up ? 0.008 : 0.014),
          d,
          (up ? 0.26 : 0.34) * hv,
          to,
          6,
          0.5,
        );
      else if (k == "K")
        str(m, t + n * 0.007, Math.min(d, 0.16), 0.4, to, 2.2, 0.6);
      else if (k == "X") str(m, t + n * 0.005, 0.07, 0.42 * hv, to, 0.25, 0.5);
      else if (k == "O") str(m, t + n * 0.005, d, 0.42 * hv, to, 7, 0.55);
      else if (k == "M")
        str(m, t + n * 0.003, Math.min(0.1, d), 0.66 * hv, to, 0.28, 0.4);
      else if (k == "Q" || k == "Z")
        str(m, t + n * 0.004, d * 0.86, 0.46, to, 3, 0.5);
      else str(m, t, d, k == "B" ? 0.62 : 0.5, to, 6, 0.5);
    });
    if (k == "X") this.m.ruido(t, 0.03, 0.05, "bandpass", 1800);
  }

  /** Una semicorchea de la banda. */
  paso(p: PasoBanda) {
    const { i, b, t, sp, acorde: c, genero: g, intensidad: I } = p;
    const m = this.m;
    const bus = m.bus;
    const W = (x: number) => (g.sw ? conSwing(x) : x);
    const V = (k: "s" | "h") => (g[k] ? g[k][i] : ".");

    // colchón, y con la banda suave, el bajo largo; con todo, la guitarra abierta
    if (!i) {
      m.colchon(c.p, t, sp * 16, I < 1 ? Math.max(0.5, g.pad) : g.pad);
      if (I < 1)
        m.oscilador(
          "triangle",
          hz(c.b + 12),
          hz(c.b + 12),
          t,
          sp * 15,
          0.4,
          bus.b,
          400,
          0.03,
        );
      if (I > 1 && g.wi)
        for (const z of [12, 12 + c.fi, 24])
          m.cuerda(c.b + z, t, sp * 15.4, 0.5 * g.wi, bus.wi, 9, 0.6);
    }
    if (p.mano) this.golpeDeMano(p.patron, i, t, sp, p.trastes, c, g, p.sonido);
    if (I < 1) return;

    // bajo
    {
      const B = (b == 3 && g.b4) || g.b;
      const k = B[i];
      if (k != ".") {
        let j = i + 1;
        while (j < 16 && B[j] == ".") j++;
        const d = Math.min(W(j) - W(i), 7) * sp * 0.9;
        m.bajo(c.b + NOTA_DEL_BAJO[k](c), t, d);
      }
    }

    // bombo
    const llena = b == 3 && (I > 1 || p.redoble) && i > 11 && !!g.s;
    {
      const K = ((b % 2 && g.k2) || g.k)[i];
      if (K != ".") {
        const h = matiz("bombo", i, this.azar);
        this.pieza("bombo", t + h.dt, (K == "x" ? 0.95 : 0.55) * h.v, () =>
          m.oscilador(
            "sine",
            135,
            42,
            t + h.dt,
            0.28,
            (K == "x" ? 0.85 : 0.5) * h.v,
            bus.d,
          ),
        );
      }
    }

    // redoblante, sus golpes fantasma, o el redoble del final
    if (!llena) {
      const K = V("s");
      if (K && K != ".") {
        const h = matiz("caja", i, this.azar);
        const v = K == "x" ? 1 : 0.3;
        this.pieza("caja", t + h.dt, (K == "x" ? 0.97 : 0.45) * h.v, () => {
          m.ruido(
            t + h.dt,
            0.3 * (v < 1 ? 0.4 : 1),
            0.4 * v * h.v,
            "highpass",
            1200,
          );
          m.oscilador(
            "triangle",
            195,
            140,
            t + h.dt,
            0.16,
            0.4 * v * h.v,
            bus.d,
          );
        });
      } else if (g.s && fantasma(g.s, i, g.fa || 0, this.azar)) {
        const v = 0.09 + this.azar() * 0.04;
        this.pieza("caja", t + 0.006, v, () => {
          m.ruido(t + 0.006, 0.07, v, "highpass", 1400);
          m.oscilador("triangle", 195, 150, t + 0.006, 0.06, v * 0.8, bus.d);
        });
      }
    } else if (i % 2 == 0 || sp > 0.17) {
      const h = matiz("caja", i, this.azar);
      this.pieza(i < 14 ? "tomAgudo" : "tomGrave", t + h.dt, 0.8 * h.v, () => {
        m.oscilador(
          "sine",
          [220, 190, 150, 120][i - 12],
          70,
          t,
          0.25,
          0.6,
          bus.d,
        );
        m.ruido(t, 0.08, 0.15, "highpass", 1500);
      });
    }

    // platillo: con todo y guitarra abierta, se abre en el último golpe
    {
      const K = V("h");
      if (K && K != ".") {
        const h = matiz("hat", i, this.azar);
        const abre = I > 1 && !!g.wi && i == 14;
        this.pieza(
          abre ? "hatAbierto" : "hat",
          t + h.dt,
          (abre ? 0.75 : K == "x" ? 0.85 : 0.45) * h.v,
          () =>
            m.ruido(
              t + h.dt,
              I > 1 && g.wi ? 0.2 : 0.05,
              (K == "x" ? 0.1 : 0.055) * h.v,
              "highpass",
              I > 1 && g.wi ? 6000 : 8000,
            ),
        );
      }
    }
    if (!i && !b && I > 1)
      this.pieza("crash", t, 0.85, () =>
        m.ruido(t, 1.9, 0.22, "highpass", 4200),
      );
  }

  /** Un acorde rasgueado despacio (al elegirlo o cambiar el sonido). */
  rasguear(trastes: readonly number[], t: number, sonido: SonidoGuitarra) {
    const to = this.bus(sonido);
    const bus = to == this.m.bus.hv ? this.m.bus.cr : to;
    trastes.forEach((f, x) => {
      if (f >= 0)
        this.m.cuerda(AL_AIRE[x] + f, t + x * 0.05, 2.2, 0.4, bus, 6, 0.5);
    });
  }

  /** Un golpe de la cuenta de entrada (n = 4 es el primero, más agudo). */
  cuenta(n: number, t: number) {
    const f = n == 4 ? 1500 : 1100;
    this.m.oscilador("triangle", f, f, t, 0.06, 0.3, this.m.bus.out);
  }

  /** Un golpe del metrónomo; el del 1 del compás, más agudo y fuerte. */
  clic(t: number, fuerte: boolean) {
    const f = fuerte ? 1500 : 1100;
    this.m.oscilador(
      "triangle",
      f,
      f,
      t,
      0.05,
      fuerte ? 0.3 : 0.2,
      this.m.bus.out,
    );
  }

  /** El acorde final, largo, con platillo. */
  final(t: number, c: Acorde, trastes: readonly number[]) {
    const m = this.m;
    m.colchon(c.p, t, 5);
    m.oscilador(
      "triangle",
      hz(c.b + 12),
      hz(c.b + 12),
      t,
      5,
      0.45,
      m.bus.b,
      400,
      0.02,
    );
    trastes.forEach((f, x) => {
      if (f >= 0)
        m.cuerda(AL_AIRE[x] + f, t + x * 0.07, 5, 0.5, m.bus.ci, 6, 0.5);
    });
    this.pieza("crash", t, 0.6, () => m.ruido(t, 1.9, 0.14, "highpass", 4500));
  }
}
