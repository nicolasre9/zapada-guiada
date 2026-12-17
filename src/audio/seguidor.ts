/*
 * Convierte las alturas sueltas que mide el oído (una cada ~15 ms) en notas:
 * cuándo empieza una nota (ataque o ligado), cuándo se estira con un bend y
 * cuándo tiene vibrato. Portado tal cual del tracker de la app original.
 */
import { midiDeHz } from "./oido";

/** Lo que reconoce el seguidor. */
export type EventoDeNota =
  /** Empieza una nota; leg: ligada a la anterior, sin púa (hammer-on, pull-off, slide). */
  | { k: "nota"; m: number; leg: boolean }
  /** La nota se estiró con un bend hasta m, desde la nota tocada `de`. */
  | { k: "bend"; m: number; de: number }
  /** La nota que suena tiene vibrato. */
  | { k: "vibrato"; m: number };

/** La nota que está sonando: m, la tocada; s, a la que llegó (con bend o ligado). */
interface Sonando {
  m: number;
  s: number;
  /** Cuándo empezó. */
  t: number;
  /** Si ya se avisó el vibrato. */
  v: boolean;
}

export class SeguidorDeNotas {
  private n: Sonando | null = null;
  /** Candidata a nota nueva y cuántas medidas seguidas lleva. */
  private c: number | null = null;
  private cN = 0;
  /** Medidas desafinadas respecto de la nota que suena. */
  private off = 0;
  /** Medidas seguidas sin altura. */
  private sil = 0;
  /** Nivel lento (para detectar ataques) y de agudos. */
  private slow = 0;
  private hs = 0;
  /** Último ataque (púa). */
  private att = -9;
  /** Desvíos recientes respecto de la nota (para el vibrato). */
  private H: { t: number; d: number }[] = [];
  /** Alturas recientes de la candidata (para ver si está firme). */
  private Q: number[] = [];

  constructor(private avisar: (e: EventoDeNota) => void) {}

  /** La nota que suena, si hay. */
  get sonando(): Readonly<Sonando> | null {
    return this.n;
  }

  /** Olvidar lo que sonaba (al abrir de nuevo la entrada). */
  reset() {
    this.n = null;
    this.c = null;
    this.H = [];
  }

  private empezar(m: number, t: number, leg: boolean) {
    this.n = { m, s: m, t, v: false };
    this.H = [];
    this.off = 0;
    this.c = null;
    this.cN = 0;
    this.avisar({ k: "nota", m, leg });
  }

  /**
   * Una medida del oído: f en Hz (0 si no hay altura), conf su confianza,
   * rms el nivel, t el momento en segundos, thr el umbral de ruido; `ahora`
   * y `agudos`, el nivel y los agudos del último instante (para los ataques).
   * Devuelve la altura en MIDI, con decimales, o null si no hay nota.
   */
  paso(
    f: number,
    conf: number,
    rms: number,
    t: number,
    thr: number,
    ahora = rms,
    agudos = 0,
  ): number | null {
    if (
      (ahora > this.slow * 1.6 || agudos > this.hs * 1.7) &&
      rms > thr &&
      t - this.att > 0.06
    )
      this.att = t;
    this.slow += (ahora - this.slow) * (ahora > this.slow ? 0.35 : 0.12);
    this.hs += (agudos - this.hs) * (agudos > this.hs ? 0.35 : 0.12);
    if (rms < thr || conf < 0.82 || !f) {
      if (++this.sil > 5) {
        this.n = null;
        this.c = null;
      }
      return null;
    }
    this.sil = 0;
    const p = midiDeHz(f);
    const m = Math.round(p);
    const d = p - m;
    if (m !== this.c) this.Q = [];
    this.Q.push(p);
    if (this.Q.length > 6) this.Q.shift();
    const firme =
      t - this.att < 0.2 ||
      Math.abs(p - this.Q[0]) < 0.018 * (this.Q.length - 1);
    const n = this.n;

    // sigue la misma nota: ¿otra púa? ¿vibrato?
    if (n && Math.abs(p - n.s) < 0.62) {
      this.c = null;
      this.cN = 0;
      this.off = 0;
      if (this.att > n.t + 0.1 && t - this.att > 0.055 && t - this.att < 0.16) {
        this.empezar(n.s, t, false);
        this.att = -9;
        return p;
      }
      this.H.push({ t, d: p - n.s });
      while (this.H.length && t - this.H[0].t > 0.65) this.H.shift();
      if (!n.v && this.H.length > 18 && t - this.H[0].t > 0.5) this.vibrato(n);
      return p;
    }

    if (n && Math.abs(d) > 0.22) this.off++;
    if (m === this.c && Math.abs(d) < 0.4) this.cN++;
    else {
      this.c = m;
      this.cN = 1;
    }
    if ((this.cN > 2 && firme) || (!n && this.cN > 1)) {
      const j = n ? m - n.s : 0;
      if (n && j == n.m - n.s) {
        // volvió a la nota tocada (bajó el bend)
        n.s = m;
        this.H = [];
        this.off = 0;
      } else if (
        n &&
        this.off > (n.s > n.m ? 1 : 3) &&
        j > 0 &&
        m - n.m < 4 &&
        t - this.att > 0.1
      ) {
        // subió de a poco, sin púa: bend
        n.s = m;
        this.H = [];
        this.off = 0;
        this.avisar({ k: "bend", m, de: n.m });
      } else if (!(
        n &&
        n.s != n.m &&
        this.off > 3 &&
        j < 0 &&
        m >= n.m &&
        t - this.att > 0.1
      )) {
        if (n && m == n.m && t - this.att > 0.12 && t - n.t < 0.3) {
          n.s = m;
          this.off = 0;
        } else this.empezar(m, t, !!n && t - this.att > 0.12);
      } else {
        // bajando de un bend
        n.s = m;
        this.off = 0;
      }
    }
    return p;
  }

  /** Si el desvío oscila parejo, avisa el vibrato. */
  private vibrato(n: Sonando) {
    const H = this.H;
    const a = H.reduce((s, h) => s + h.d, 0) / H.length;
    let z = 0;
    let sd = 0;
    H.forEach((h, i) => {
      sd += (h.d - a) ** 2;
      if (i && (h.d - a) * (H[i - 1].d - a) < 0) z++;
    });
    if (Math.sqrt(sd / H.length) > 0.06 && z > 3 && z < 14) {
      n.v = true;
      this.avisar({ k: "vibrato", m: n.s });
    }
  }
}
