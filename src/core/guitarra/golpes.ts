import type { Acorde } from "../teoria/tipos";
import { md } from "../teoria/notas";

/** Una cuerda que suena en un golpe: [cuerda (0 = 6ª ... 5 = 1ª), traste]. */
export type CuerdaTocada = [cuerda: number, traste: number];

/**
 * Qué cuerdas y trastes toca un golpe de la mano derecha (ver GOLPES),
 * en el orden en que los recorre la púa.
 * `i` es el casillero (semicorchea) del compás: en los impares la púa sube.
 * `trastes` es la forma del acorde que se toca y `c`, el acorde.
 */
export function cuerdasDelGolpe(
  k: string,
  i: number,
  trastes: readonly number[],
  c: Acorde,
): CuerdaTocada[] {
  if (k == ".") return [];
  if ("OMQZ".includes(k)) {
    // quintas: en la 6ª y la 5ª, o en la 5ª y la 4ª si la fundamental queda alta
    const n0 = md(c.r - 4);
    const x = n0 > 7 ? 1 : 0;
    const n = x ? md(c.r - 9) : n0;
    const v = c.fi - 5;
    return k == "O"
      ? [
          [x, n],
          [x + 1, n + v],
          [x + 2, n + 2],
        ]
      : [
          [x, n],
          [x + 1, n + (k == "Z" ? 4 : v)],
        ];
  }
  const on = [0, 1, 2, 3, 4, 5].filter((x) => trastes[x] >= 0);
  if ("RXK".includes(k))
    return (i % 2 ? on.slice(-4).reverse() : k == "K" ? on.slice(-4) : on).map(
      (x) => [x, trastes[x]],
    );
  const x = k == "B" ? on[0] : 6 - Number(k);
  return trastes[x] >= 0 ? [[x, trastes[x]]] : [];
}
