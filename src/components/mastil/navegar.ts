/*
 * El mástil con el teclado: es una sola parada de Tab y se recorre con las
 * flechas. Arriba y abajo cambian de cuerda (la 1ª, la más aguda, va arriba);
 * izquierda y derecha, de traste (al revés para zurdos, como se ve). Inicio y
 * Fin van a la primera y a la última nota de la cuerda.
 */

/** Lo que hace falta de cada nota para moverse: su índice, cuerda y traste. */
export interface Punto {
  i: number;
  s: number;
  f: number;
}

export type Direccion = "arriba" | "abajo" | "izquierda" | "derecha";

const DIRECCIONES: Partial<Record<string, Direccion>> = {
  ArrowUp: "arriba",
  ArrowDown: "abajo",
  ArrowLeft: "izquierda",
  ArrowRight: "derecha",
};

/** La dirección de una flecha, o undefined si la tecla no es una flecha. */
export const direccionDe = (key: string) => DIRECCIONES[key];

/**
 * La nota a la que se va desde `desde` en esa dirección, o undefined si no
 * hay ninguna para ese lado.
 *
 * Cambiando de cuerda gana la cuerda más cercana y, en ella, el traste más
 * cercano. Cambiando de traste se queda en la misma cuerda si puede; si no,
 * va al traste más cercano para ese lado, en la cuerda más cercana.
 */
export function vecina<T extends Punto>(
  notas: readonly T[],
  desde: Punto,
  d: Direccion,
  zurdo = false,
): T | undefined {
  const horizontal = d == "izquierda" || d == "derecha";
  // para un zurdo los trastes graves quedan a la derecha
  const sube = horizontal ? (d == "derecha") != zurdo : d == "abajo";
  let mejor: T | undefined;
  let puntaje = Infinity;
  for (const n of notas) {
    const ds = n.s - desde.s;
    const df = n.f - desde.f;
    const paso = horizontal ? df : ds;
    if (sube ? paso <= 0 : paso >= 0) continue;
    const p = horizontal
      ? (ds ? 1000 : 0) + Math.abs(df) * 10 + Math.abs(ds)
      : Math.abs(ds) * 1000 + Math.abs(df) * 10 + (df > 0 ? 1 : 0);
    if (p < puntaje) {
      puntaje = p;
      mejor = n;
    }
  }
  return mejor;
}

/** La primera (o la última) nota de la cuerda de `desde`, como se ve. */
export function extremo<T extends Punto>(
  notas: readonly T[],
  desde: Punto,
  fin: boolean,
  zurdo = false,
): T | undefined {
  const deLaCuerda = notas.filter((n) => n.s == desde.s);
  deLaCuerda.sort((a, b) => a.f - b.f);
  return fin != zurdo ? deLaCuerda.at(-1) : deLaCuerda[0];
}

/**
 * La nota que recibe el Tab al entrar al mástil: la última que tuvo el foco
 * si sigue a la vista; si no, la que suena, una sugerida o la más grave de
 * la cuerda del medio.
 */
export function laDelTab<T extends Punto & { activa?: boolean }>(
  notas: readonly T[],
  antes: number | null,
  sugeridas: readonly number[] = [],
): T | undefined {
  return (
    notas.find((n) => n.i == antes) ??
    notas.find((n) => n.activa) ??
    notas.find((n) => sugeridas.includes(n.i)) ??
    [...notas].sort(
      (a, b) => Math.abs(a.s - 3.5) - Math.abs(b.s - 3.5) || a.f - b.f,
    )[0]
  );
}
