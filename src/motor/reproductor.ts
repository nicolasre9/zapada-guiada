/*
 * El reproductor de tomas: con el reloj de la banda, en cada semicorchea toca
 * las púas de la toma que empiezan ahí y su acompañamiento (la banda con la
 * canción con que se grabó, o el clic). Anota cuándo suena cada semicorchea
 * para que la pantalla siga por dónde va.
 */
import { largoDe, punteosPorSemicorchea, type Punteo, type Toma } from "@/core";

export interface DependenciasReproductor {
  /** Toca una púa en t (s), a sp segundos por semicorchea. */
  puntear: (p: Punteo, t: number, sp: number, juntas: number) => void;
  /** El acompañamiento de la semicorchea k de la toma. */
  acompanar: (k: number, t: number, sp: number) => void;
  /** Corre una semicorchea si la toma va con balanceo (blues). */
  swing: (b: number) => number;
  /** Si al terminar vuelve a empezar (se lee en vivo). */
  bucle: () => boolean;
}

/** Una semicorchea de la toma, cuando suena. */
interface Paso {
  t: number;
  k: number;
  sp: number;
}

/** Cuánto se deja sonar la última nota antes de dar la toma por terminada. */
const COLA_FINAL = 0.4;

export class Reproductor {
  /** La toma que suena, o null. */
  toma: Toma | null = null;
  /** La próxima semicorchea a programar. */
  k = 0;
  /** Cuándo termina (la hora de la semicorchea después de la última). */
  fin: number | null = null;
  private punteos = new Map<number, Punteo[]>();
  private cola: Paso[] = [];
  private marca: Paso | null = null;

  constructor(private d: DependenciasReproductor) {}

  empezar(toma: Toma) {
    this.toma = toma;
    this.punteos = punteosPorSemicorchea(toma);
    this.k = 0;
    this.fin = null;
    this.cola = [];
    this.marca = null;
  }

  /**
   * La misma toma, editada mientras suena: sigue por donde iba con las notas
   * nuevas (lo ya programado, unas centésimas, suena como estaba).
   */
  cambiar(toma: Toma) {
    if (this.toma?.id != toma.id) return;
    this.toma = toma;
    this.punteos = punteosPorSemicorchea(toma);
  }

  parar() {
    this.toma = null;
    this.punteos = new Map();
    this.fin = null;
    this.cola = [];
    this.marca = null;
  }

  /** Programa la semicorchea que suena en nt (sin balanceo). */
  programar(nt: number, sp: number) {
    if (!this.toma || this.fin != null) return;
    if (this.k >= largoDe(this.toma)) {
      if (!this.d.bucle()) {
        this.fin = nt;
        return;
      }
      this.k = 0;
    }
    const k = this.k;
    const t = nt + (this.d.swing(k) - k) * sp;
    const l = this.punteos.get(k) ?? [];
    for (const p of l) this.d.puntear(p, t, sp, l.length);
    this.d.acompanar(k, t, sp);
    this.cola.push({ t, k, sp });
    this.k++;
  }

  /**
   * Por dónde va (semicorchea de la toma, con fracción) a la hora `ahora`, o
   * null si todavía no sonó nada.
   */
  donde(ahora: number): number | null {
    while (this.cola[0] && this.cola[0].t <= ahora)
      this.marca = this.cola.shift()!;
    const m = this.marca;
    if (!m) return null;
    return m.k + Math.min(1, Math.max(0, (ahora - m.t) / m.sp));
  }

  /** Si ya terminó de sonar (sin repetir). */
  terminada(ahora: number) {
    return this.fin != null && ahora >= this.fin + COLA_FINAL;
  }
}
