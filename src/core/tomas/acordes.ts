/*
 * Los acordes de una toma, como los tocaba la banda al grabarla: con la forma
 * elegida de cada compás (la simple o la de más atmósfera) y su nombre en el
 * tono de la canción.
 */
import type { Tema } from "../datos/temas";
import { versiones } from "../guitarra/formas";
import type { Version } from "../guitarra/tipos";
import { MODOS } from "../teoria/datos";
import { md, notacionDe } from "../teoria/notas";
import type { Sistema } from "../teoria/tipos";

/** La forma con que se toca cada compás de la canción. */
export function formasDeLaCancion(
  c: Pick<Tema, "c" | "v" | "k">,
  sistema: Sistema,
): Version[] {
  const cf = MODOS[c.k.mo].f.map((x) => md(x + c.k.r));
  const cifrado = notacionDe(c.k, sistema).cifrado;
  return c.c.map((id, i) => {
    const v = versiones(id, cf, cifrado);
    return v[Math.min(c.v[i] || 0, v.length - 1)];
  });
}
