/*
 * Reloj de la banda, sobre el Transport de Tone.js: una cuenta de entrada de
 * negras y después un paso por semicorchea. Cada llamada recibe el tiempo
 * exacto del contexto de audio en que tiene que sonar.
 */
import { getTransport } from "tone";

export interface OpcionesReloj {
  bpm: number;
  /** Negras de cuenta antes de empezar (0 para ninguna). */
  cuenta: number;
  /** Cada negra de la cuenta: n es cuántas faltan (4, 3, 2, 1). */
  alContar(n: number, tiempo: number): void;
  /** Cada semicorchea, desde la primera después de la cuenta. */
  alPaso(tiempo: number): void;
  /** Segundos de margen antes de la primera nota. */
  margen?: number;
}

export class Reloj {
  private get transport() {
    return getTransport();
  }

  iniciar(o: OpcionesReloj) {
    const tr = this.transport;
    this.parar();
    tr.bpm.value = o.bpm;
    const negra = tr.PPQ;
    for (let i = 0; i < o.cuenta; i++)
      tr.schedule((t) => o.alContar(o.cuenta - i, t), `${negra * i}i`);
    tr.scheduleRepeat((t) => o.alPaso(t), "16n", `${negra * o.cuenta}i`);
    tr.start(`+${o.margen ?? 0.15}`);
  }

  parar() {
    const tr = this.transport;
    tr.stop();
    tr.cancel(0);
    tr.position = 0;
  }

  /** Cambia el tempo sin cortar. */
  tempo(bpm: number) {
    this.transport.bpm.value = bpm;
  }
}
