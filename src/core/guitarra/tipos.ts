/** Trastes de 6ª a 1ª cuerda (-1 = no se toca) y dedos de cada una (0 = ninguno). */
export type Digitacion = [trastes: number[], dedos: number[]];

/** Una forma de tocar un acorde: [nombre, trastes, dedos] y, si es variante, su id. */
export type Version =
  | [nombre: string, trastes: number[], dedos: number[]]
  | [nombre: string, trastes: number[], dedos: number[], id: string];
