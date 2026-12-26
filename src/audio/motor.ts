/*
 * Motor de audio: mezcla, efectos y los instrumentos de la página.
 *
 * La mezcla (buses, amplificadores, reverb, delay, compresor) está hecha con
 * Tone.js. Cada nota es una fuente propia del contexto de Tone, así se pueden
 * automatizar a mano su velocidad (bends, slides y vibrato) y su volumen.
 * Las guitarras y el bajo usan muestras grabadas; mientras cargan, la guitarra
 * suena sintetizada y el bajo con osciladores.
 */
import {
  Compressor,
  FeedbackDelay,
  Filter,
  Gain,
  Reverb,
  ToneAudioBuffers,
  WaveShaper,
  connect,
  getContext,
  start as iniciarTone,
  type ToneAudioNode,
} from "tone";

import { cuerdaSintetica } from "./cuerda";
import {
  KIT,
  MUESTRAS,
  capaPara,
  rutaGolpe,
  type PiezaKit,
  hz,
  midiDeNombre,
  muestraPara,
  rutaMuestra,
  type InstrumentoId,
} from "./muestras";

/** Buses de entrada de la mezcla. */
export interface Buses {
  /** Salida general (antes del compresor). */
  out: Gain;
  /** Volúmenes: l guitarra que improvisa, a ambiente, b bajo, d batería, c acordes. */
  l: Gain;
  a: Gain;
  b: Gain;
  d: Gain;
  c: Gain;
  /** Guitarra que improvisa (con overdrive). */
  li: Gain;
  /** Guitarra de fondo, abierta y distorsionada. */
  wi: Gain;
  /** Acordes: limpia, con crunch y pesada. */
  ci: Gain;
  cr: Gain;
  hv: Gain;
  /** Colchón de sintetizador. */
  pd: Filter;
}

/** Volúmenes de 0 a 100 de cada bus. */
export type Volumenes = Record<"l" | "a" | "b" | "d" | "c", number>;

/** Una nota de una frase, como la arma el núcleo de generación. */
export interface NotaDeFrase {
  b: number;
  d: number;
  m: number;
  n: { m: number };
  t: string;
  x: string;
}

type Nodo = AudioNode;
type Fuente = AudioScheduledSourceNode;

interface Voz {
  buffer: AudioBuffer;
  /** Velocidad de reproducción para llegar a la nota. */
  k: number;
  /** Ganancia para que todas las muestras tengan el mismo pico. */
  nf: number;
  grabada: boolean;
}

interface Banco {
  buffers: Map<number, { buffer: AudioBuffer; nf: number }>;
  notas: number[];
}

const PICO = 0.8;
/** Nivel de la capa más fuerte de cada pieza de la batería. */
const NIVEL: Record<PiezaKit, number> = {
  bombo: 0.95,
  caja: 0.7,
  hat: 0.32,
  hatAbierto: 0.28,
  crash: 0.38,
  tomAgudo: 0.6,
  tomGrave: 0.65,
};

export class MotorAudio {
  /** Contexto de audio (el de Tone). Existe después de iniciar(). */
  ctx!: AudioContext;
  bus!: Buses;
  /** Si los acordes limpios suenan con guitarra de nylon. */
  acustica = false;
  private delay!: FeedbackDelay;
  private ruidoBuf!: AudioBuffer;
  private fuentes = new Set<Fuente>();
  private sinteticas = new Map<string, AudioBuffer>();
  private bancos: Partial<Record<InstrumentoId, Banco>> = {};
  private listo = false;
  /** Si ya se fijaron los volúmenes una vez, y la espera para fijarlos. */
  private conVolumen = false;
  private esperaVolumen: ReturnType<typeof setTimeout> | undefined;
  /** Capas de cada pieza de la batería y su ganancia para igualarlas. */
  private kit: Partial<Record<PiezaKit, { capas: AudioBuffer[]; nf: number }>> =
    {};

  /** Arranca (o reanuda) el audio. Llamar desde un gesto del usuario. */
  iniciar() {
    void iniciarTone();
    if (this.listo) return;
    this.listo = true;
    this.ctx = getContext().rawContext as unknown as AudioContext;
    this.armarMezcla();
    this.ruidoBuf = this.ctx.createBuffer(
      1,
      this.ctx.sampleRate * 2,
      this.ctx.sampleRate,
    );
    const a = this.ruidoBuf.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    for (const id of Object.keys(MUESTRAS) as InstrumentoId[]) this.cargar(id);
    for (const p of Object.keys(KIT) as PiezaKit[]) this.cargarPieza(p);
  }

  /** Segundos del reloj de audio. */
  ahora() {
    return this.ctx.currentTime;
  }

  /** Latencia de salida estimada, para dibujar a tiempo con lo que suena. */
  latencia() {
    return this.ctx.outputLatency || 0;
  }

  private armarMezcla() {
    const G = (v: number) => new Gain(v);
    const F = (type: BiquadFilterType, frequency: number, gain = 0, Q = 0.7) =>
      new Filter({ type, frequency, gain, Q });
    const sat = (k: number) => {
      const w = new WaveShaper((x) => Math.tanh(k * x), 2048);
      w.oversample = "4x";
      return w;
    };
    const comp = new Compressor({ threshold: -16, ratio: 4 }).toDestination();
    const out = G(0.9).connect(comp);
    const reverb = new Reverb({ decay: 3.4, preDelay: 0.01, wet: 1 });
    reverb.chain(G(0.5), out);
    this.delay = new FeedbackDelay({
      delayTime: 0.68,
      feedback: 0.38,
      maxDelay: 2,
      wet: 1,
    });
    const dlp = F("lowpass", 2400);
    this.delay.connect(dlp);
    dlp.connect(out);
    dlp.connect(reverb);
    const envio = (de: ToneAudioNode, a: ToneAudioNode, v: number) =>
      de.chain(G(v), a);
    const [l, a, b, d, c] = [0, 0, 0, 0, 0].map(() => G(0).connect(out));
    envio(l, this.delay, 0.34);
    envio(l, reverb, 0.38);
    envio(a, reverb, 0.42);
    envio(c, reverb, 0.42);
    envio(d, reverb, 0.2);

    const li = G(1);
    li.chain(
      F("highpass", 160),
      sat(7),
      F("peaking", 1100, 4, 0.8),
      F("lowpass", 3200),
      G(0.3),
      l,
    );
    const wi = G(1);
    wi.chain(F("highpass", 90), sat(18), F("lowpass", 2600), G(0.2), a);
    const ci = G(0.55);
    ci.chain(F("lowpass", 5200), c);
    envio(ci, this.delay, 0.12);
    const cr = G(0.8);
    const c1 = G(0.34);
    cr.chain(F("highpass", 110), sat(4), F("lowpass", 3400), c1, c);
    envio(c1, this.delay, 0.12);
    const hv = G(1);
    const c2 = G(0.2);
    hv.chain(
      F("highpass", 95),
      F("peaking", 750, 5, 0.7),
      sat(26),
      F("peaking", 420, -4, 0.8),
      F("lowpass", 3900),
      c2,
      c,
    );
    envio(c2, this.delay, 0.05);
    const pd = F("lowpass", 1000);
    pd.chain(G(0.16), a);
    this.bus = { out, l, a, b, d, c, li, wi, ci, cr, hv, pd };
  }

  /** Ajusta el delay al tempo. */
  tempo(bpm: number) {
    if (this.listo) this.delay.delayTime.rampTo(Math.min(1.9, 45 / bpm), 0.05);
  }

  /**
   * Los volúmenes van directo al nodo del navegador y no con una rampa de
   * Tone: Chrome pierde las rampas de un canal por el que todavía no pasa
   * sonido, y al empezar dejaba en 0 la guitarra guía y la atmósfera. La
   * primera vez se fijan de una; después se acercan de a poco (sin
   * chasquidos) y al final se fijan igual, por si el canal estaba en silencio.
   */
  volumenes(v: Volumenes) {
    if (!this.listo) return;
    const buses = (["l", "a", "b", "d", "c"] as const).map(
      (k) =>
        [(this.bus[k].input as GainNode).gain, (v[k] / 100) ** 1.6] as const,
    );
    const fijar = () => {
      for (const [p, x] of buses) {
        p.cancelScheduledValues(0);
        p.value = x;
      }
    };
    clearTimeout(this.esperaVolumen);
    if (!this.conVolumen) {
      this.conVolumen = true;
      fijar();
      return;
    }
    const t = this.ctx.currentTime;
    for (const [p, x] of buses) p.setTargetAtTime(x, t, 0.015);
    this.esperaVolumen = setTimeout(fijar, 150);
  }

  /* ---------- muestras ---------- */

  private cargar(id: InstrumentoId) {
    const urls = Object.fromEntries(
      MUESTRAS[id].map((n) => [n, rutaMuestra(id, n)]),
    );
    const bs = new ToneAudioBuffers({
      urls,
      onload: () => {
        const banco: Banco = { buffers: new Map(), notas: [] };
        for (const n of MUESTRAS[id]) {
          const buffer = bs.get(n).get();
          if (!buffer) continue;
          const m = midiDeNombre(n);
          banco.buffers.set(m, { buffer, nf: PICO / pico(buffer) });
          banco.notas.push(m);
        }
        if (banco.notas.length) this.bancos[id] = banco;
      },
      onerror: () => {
        // sin muestras: sigue sonando sintetizado
      },
    });
  }

  private cargarPieza(p: PiezaKit) {
    const urls = Object.fromEntries(
      Array.from({ length: KIT[p] }, (_, k) => [k, rutaGolpe(p, k + 1)]),
    );
    const bs = new ToneAudioBuffers({
      urls,
      onload: () => {
        const capas = Array.from({ length: KIT[p] }, (_, k) => bs.get(k).get());
        if (capas.some((c) => !c)) return;
        const lista = capas as AudioBuffer[];
        // la capa más fuerte marca el nivel de la pieza; las demás quedan
        // más suaves, como se grabaron
        this.kit[p] = {
          capas: lista,
          nf: NIVEL[p] / pico(lista[lista.length - 1]),
        };
      },
      onerror: () => {
        // sin muestras: la batería sigue sintetizada
      },
    });
  }

  /** ¿Ya cargó la batería grabada? */
  get bateriaLista() {
    return (Object.keys(KIT) as PiezaKit[]).every((p) => this.kit[p]);
  }

  /**
   * Un golpe de la batería grabada, con fuerza v (0–1): elige la capa según la
   * fuerza y afina el volumen dentro de ella. Devuelve false si todavía no
   * cargó (para tocar la versión sintetizada).
   */
  golpe(p: PiezaKit, t: number, v: number) {
    const k = this.kit[p];
    if (!k || !this.listo) return false;
    const x = Math.max(0, Math.min(1, v));
    const buffer = k.capas[capaPara(x, k.capas.length)];
    const s = this.reg(this.ctx.createBufferSource());
    const g = this.ctx.createGain();
    s.buffer = buffer;
    g.gain.value = k.nf * (0.7 + 0.3 * x);
    s.connect(g);
    this.a(g, this.bus.d);
    s.start(Math.max(t, this.ctx.currentTime));
    return true;
  }

  /** ¿Ya cargaron las muestras de este instrumento? */
  tieneMuestras(id: InstrumentoId) {
    return !!this.bancos[id];
  }

  /** ¿Ya cargaron las muestras de todos los instrumentos? */
  get muestrasListas() {
    return Object.keys(MUESTRAS).every(
      (id) => this.bancos[id as InstrumentoId],
    );
  }

  private voz(id: InstrumentoId, m: number, T: number, br: number): Voz {
    const banco = this.bancos[id];
    if (banco) {
      const { midi, velocidad } = muestraPara(m, banco.notas);
      const { buffer, nf } = banco.buffers.get(midi)!;
      return { buffer, k: velocidad, nf, grabada: true };
    }
    return { buffer: this.sintetica(m, T, br), k: 1, nf: 1, grabada: false };
  }

  private sintetica(m: number, T: number, br: number) {
    const key = m + "|" + T;
    let b = this.sinteticas.get(key);
    if (!b) {
      const y = cuerdaSintetica(m, T, br, this.ctx.sampleRate);
      b = this.ctx.createBuffer(1, y.length, this.ctx.sampleRate);
      b.copyToChannel(y as Float32Array<ArrayBuffer>, 0);
      this.sinteticas.set(key, b);
    }
    return b;
  }

  /** Deja listas de antemano las notas sintetizadas que se van a usar. */
  precargar(notas: Iterable<number>) {
    if (this.bancos.electrica) return;
    for (const m of notas) this.sintetica(m, 16, 0.6);
  }

  private guitarraPara(to: unknown): InstrumentoId {
    return to === this.bus.ci && this.acustica ? "nylon" : "electrica";
  }

  /* ---------- fuentes ---------- */

  private reg<T extends Fuente>(s: T): T {
    this.fuentes.add(s);
    s.onended = () => this.fuentes.delete(s);
    return s;
  }

  private gain(v = 1) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  private filtro(type: BiquadFilterType, f: number) {
    const q = this.ctx.createBiquadFilter();
    q.type = type;
    q.frequency.value = f;
    return q;
  }

  private a(nodo: Nodo, destino: ToneAudioNode | Nodo) {
    connect(nodo, destino);
  }

  /** Corta todo lo que está sonando o programado. */
  callar() {
    for (const s of this.fuentes)
      try {
        s.stop();
      } catch {
        // ya había terminado
      }
    this.fuentes.clear();
  }

  /* ---------- instrumentos ---------- */

  /**
   * Una cuerda pulsada (str): nota m en t, durante d segundos, con volumen v,
   * hacia el bus `to`. T es cuánto tarda en apagarse y br su brillo, como en
   * una cuerda real: valores chicos son notas apagadas con la palma.
   */
  cuerda(
    m: number,
    t: number,
    d: number,
    v: number,
    to: ToneAudioNode,
    T: number,
    br: number,
    vib = false,
  ) {
    const V = this.voz(this.guitarraPara(to), m, T, br);
    const s = this.reg(this.ctx.createBufferSource());
    const g = this.ctx.createGain();
    s.buffer = V.buffer;
    s.playbackRate.value = V.k;
    const vol = v * V.nf;
    g.gain.setValueAtTime(vol, t);
    if (V.grabada) g.gain.setTargetAtTime(0, t + 0.002, T / 6.9);
    else g.gain.setValueAtTime(vol, t + d);
    g.gain.setTargetAtTime(0, t + d, 0.03);
    if (vib) {
      const o = this.reg(this.ctx.createOscillator());
      const a = this.ctx.createGain();
      o.frequency.value = 5.1;
      a.gain.setValueAtTime(0, t + 0.3);
      a.gain.linearRampToValueAtTime(0.0075 * V.k, t + 0.9);
      o.connect(a).connect(s.playbackRate);
      o.start(t);
      o.stop(t + d + 0.1);
    }
    if (V.grabada) {
      // las notas apagadas pierden agudos
      const f = this.filtro("lowpass", Math.min(16000, 1200 * 2 ** (br * 5)));
      s.connect(f).connect(g);
    } else s.connect(g);
    this.a(g, to);
    s.start(t);
    s.stop(t + d + 0.2);
  }

  /**
   * Las notas ligadas de una frase (chain): desde la nota k, todas las que
   * siguen con hammer-on, pull-off o slide suenan con una sola púa, cambiando
   * la velocidad de la misma fuente. También hace bends y vibrato.
   * W convierte posiciones en semicorcheas a tiempo con balanceo.
   */
  ligada(
    l: readonly NotaDeFrase[],
    k: number,
    t: number,
    sp: number,
    W: (b: number) => number,
    vibratoEnBend: boolean,
    to: ToneAudioNode = this.bus.li,
    /** Volumen de la púa: menos si suenan varias cuerdas juntas. */
    v = 0.9,
  ) {
    const a = l[k];
    const B = a.n.m;
    const V = this.voz(this.guitarraPara(to), B, 16, 0.6);
    const R = (m: number) => V.k * 2 ** ((m - B) / 12);
    let j = k;
    while (l[j + 1]?.t) j++;
    const E = t + (W(l[j].b + l[j].d) - W(a.b)) * sp * 0.97;
    const s = this.reg(this.ctx.createBufferSource());
    const g = this.ctx.createGain();
    const pr = s.playbackRate;
    s.buffer = V.buffer;
    pr.setValueAtTime(R(B), t);
    g.gain.setValueAtTime(v * V.nf, t);
    for (let i = k; i <= j; i++) {
      const e = l[i];
      const T = t + (W(e.b) - W(a.b)) * sp;
      const Z = i == j ? E : t + (W(l[i + 1].b) - W(a.b)) * sp;
      if (i > k) {
        if (e.t == "s") {
          pr.setValueAtTime(R(l[i - 1].m), T - 0.11);
          pr.linearRampToValueAtTime(R(e.n.m), T);
        } else {
          pr.setValueAtTime(R(e.n.m), T);
          g.gain.setValueAtTime(
            (e.t == "h" ? 0.86 : 0.8) * (v / 0.9) * V.nf,
            T,
          );
        }
      }
      let Vi = T + 0.3;
      if (e.x == "b") {
        const u = Math.min(0.42, e.d * sp * 0.35);
        pr.setValueAtTime(R(e.n.m), T + 0.09);
        pr.linearRampToValueAtTime(R(e.m), T + 0.09 + u);
        Vi = T + 0.25 + u;
      }
      if ((e.x == "v" || (e.x == "b" && vibratoEnBend)) && Z - Vi > 0.25) {
        const o = this.reg(this.ctx.createOscillator());
        const q = this.ctx.createGain();
        o.frequency.value = 5.2;
        q.gain.setValueAtTime(0, Vi);
        q.gain.linearRampToValueAtTime(0.013 * R(e.m), Vi + 0.35);
        o.connect(q).connect(pr);
        o.start(Vi);
        o.stop(Z);
      }
    }
    g.gain.setValueAtTime((j == k ? 0.9 : 0.8) * (v / 0.9) * V.nf, E);
    g.gain.linearRampToValueAtTime(0, E + 0.1);
    s.connect(g);
    this.a(g, to);
    s.start(t);
    s.stop(E + 0.12);
  }

  /** Una nota del bajo. Con muestras, un bajo eléctrico; si no, dos osciladores. */
  bajo(m: number, t: number, d: number) {
    const banco = this.bancos.bajo;
    if (!banco) {
      this.oscilador(
        "sawtooth",
        hz(m),
        hz(m),
        t,
        d * 1.3,
        0.4,
        this.bus.b,
        420,
        0.01,
      );
      this.oscilador(
        "triangle",
        hz(m + 12),
        hz(m + 12),
        t,
        d * 1.2,
        0.3,
        this.bus.b,
        700,
        0.01,
      );
      return;
    }
    const { midi, velocidad } = muestraPara(m, banco.notas);
    const { buffer, nf } = banco.buffers.get(midi)!;
    const s = this.reg(this.ctx.createBufferSource());
    const g = this.ctx.createGain();
    s.buffer = buffer;
    s.playbackRate.value = velocidad;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.75 * nf, t + 0.006);
    g.gain.setTargetAtTime(0, t + d, 0.06);
    s.connect(this.filtro("lowpass", 1400)).connect(g);
    this.a(g, this.bus.b);
    s.start(t);
    s.stop(t + d + 0.4);
  }

  /** Un oscilador con ataque y caída (osc): bombo, bajo sintetizado, clic. */
  oscilador(
    ty: OscillatorType,
    f0: number,
    f1: number,
    t: number,
    d: number,
    v: number,
    to: ToneAudioNode,
    corte = 0,
    at = 0.005,
  ) {
    const o = this.reg(this.ctx.createOscillator());
    const g = this.ctx.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f0, t);
    if (f1 != f0) o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + at);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    const x: Nodo = corte ? o.connect(this.filtro("lowpass", corte)) : o;
    x.connect(g);
    this.a(g, to);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  /** Ruido filtrado (nz): redoblante, platillos. */
  ruido(t: number, d: number, v: number, ty: BiquadFilterType, f: number) {
    const s = this.reg(this.ctx.createBufferSource());
    const g = this.ctx.createGain();
    s.buffer = this.ruidoBuf;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(this.filtro(ty, f)).connect(g);
    this.a(g, this.bus.d);
    s.start(t);
    s.stop(t + d);
  }

  /** Colchón de sintetizador con las notas p (pad). */
  colchon(p: readonly number[], t: number, d: number, v = 1) {
    if (!v) return;
    for (const m of p)
      for (const z of [-5, 6]) {
        const o = this.reg(this.ctx.createOscillator());
        const g = this.gain(0);
        o.type = "sawtooth";
        o.frequency.value = hz(m);
        o.detune.value = z;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2 * v, t + d * 0.3);
        g.gain.setValueAtTime(0.2 * v, t + d * 0.85);
        g.gain.linearRampToValueAtTime(0, t + d * 1.15);
        o.connect(g);
        this.a(g, this.bus.pd);
        o.start(t);
        o.stop(t + d * 1.15 + 0.02);
      }
  }
}

function pico(b: AudioBuffer) {
  let mx = 0;
  for (let c = 0; c < b.numberOfChannels; c++) {
    const a = b.getChannelData(c);
    for (let i = 0; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i]));
  }
  return mx || 1;
}
