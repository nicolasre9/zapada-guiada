/*
 * Deshacer los cambios de la canción: antes de cada uno se guarda cómo
 * estaban la canción abierta, las propias y el tempo. Van juntas porque las
 * propias se guardan solas: volver atrás tiene que arreglar también la copia
 * guardada. Dura mientras la página está abierta.
 */
import { reponerPropia, type EstadoCanciones, type Quitada } from "./cancion";

/** Cuántos cambios se pueden deshacer. */
export const MAX_CAMBIOS = 50;

export class HistorialDeCanciones {
  /** Cómo estaba antes de cada cambio, como texto; el último, al final. */
  private pasos: { antes: string; seguido?: string }[] = [];

  /** El último cambio, para reconocerlo después. */
  get ultimo(): object | undefined {
    return this.pasos.at(-1);
  }

  /**
   * Una canción borrada volvió a la lista (sin pasar por volver): ese cambio
   * se olvida y vuelve también en los de después, para que deshacerlos no la
   * borre otra vez. Devuelve si el cambio seguía ahí.
   */
  reponer(paso: object | undefined, q: Quitada) {
    const k = this.pasos.findIndex((p) => p == paso);
    if (k < 0) return false;
    this.pasos.splice(k, 1);
    for (const p of this.pasos.slice(k)) {
      const E = JSON.parse(p.antes) as EstadoCanciones;
      reponerPropia(E, q);
      p.antes = JSON.stringify(E);
    }
    return true;
  }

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
