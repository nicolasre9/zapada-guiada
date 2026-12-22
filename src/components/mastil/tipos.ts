import type { NotaVisible } from "./enlaces";

export interface Efectos {
  /** Onda sobre el mar y la cuerda que vibra. */
  onda: boolean;
  /** El disco salta al tocarlo. */
  salto: boolean;
  /** Un brillo del color de la función. */
  brillo: boolean;
}

export type EstiloEnlaces = "clasicos" | "renovados";

export interface NotaDelMastil extends NotaVisible {
  etiqueta: string;
  /** Texto para lectores de pantalla. */
  descripcion: string;
  /** La que suena ahora (o se acaba de tocar). */
  activa?: boolean;
  /** Reposo del acorde que viene: conviene llegar ahí. */
  proxima?: boolean;
  /** Fuera de la zona que importa ahora: se ve más tenue. */
  tenue?: boolean;
  /** En Riffs: qué número de nota del riff es. */
  orden?: number;
}
