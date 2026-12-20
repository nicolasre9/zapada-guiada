/*
 * Deshacer los cambios de la canción: antes de cada uno se guarda cómo
 * estaban la canción abierta, las propias y el tempo. Van juntas porque las
 * propias se guardan solas: volver atrás tiene que arreglar también la copia
 * guardada. Dura mientras la página está abierta.
 */
import type { EstadoCanciones } from "./cancion";

/** Cuántos cambios se pueden deshacer. */
export const MAX_CAMBIOS = 50;

export class HistorialDeCanciones {
  /** Cómo estaba antes de cada cambio, como texto; el último, al final. */
  private pasos: { antes: string; seguido?: string }[] = [];

  get hay() {
    return this.pasos.length > 0;
  }

  /**
   * Guarda cómo está, antes de cambiarla. Los cambios con el mismo `seguido`
   * (mover el tempo) cuentan como uno solo si van uno detrás de otro.
   */
  recordar({ song, mis, bpm }: EstadoCanciones, seguido?: string) {
    if (seguido && this.pasos.at(-1)?.seguido == seguido) return;
    this.pasos.push({ antes: JSON.stringify({ song, mis, bpm }), seguido });
    if (this.pasos.length > MAX_CAMBIOS) this.pasos.shift();
  }

  /** Vuelve a como estaba antes del último cambio. Devuelve si había. */
  volver(E: EstadoCanciones) {
    const x = this.pasos.pop();
    if (!x) return false;
    const { song, mis, bpm } = JSON.parse(x.antes) as EstadoCanciones;
    Object.assign(E, { song, mis, bpm });
    return true;
  }
}
