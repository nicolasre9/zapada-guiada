/*
 * El lugar de las tarjetas: la bienvenida, la línea de cada modo y la
 * consigna van siempre en el mismo, donde no hay notas. En una pantalla ancha
 * es el cielo, entre la canción y los modos; si no, el renglón de la leyenda
 * (que se esconde mientras tanto). El lugar está reservado aunque no haya
 * tarjeta, así el mástil no se mueve cuando aparece.
 */

/** Entra una tarjeta entre la canción y los modos. */
export const CIELO_ANCHO = "(min-width: 1180px) and (min-height: 561px)";

/** El alto reservado en el cielo. */
export const ALTO_EN_EL_CIELO = "h-[144px]";

export const TARJETA =
  "pointer-events-auto w-full overflow-hidden rounded-2xl bg-deep text-[15px] leading-snug shadow-lg ring-1 ring-line ring-inset";

/** En el renglón de la leyenda: 44 px de alto, dos líneas. */
export const TARJETA_FINA =
  "flex h-11 flex-col justify-center rounded-xl px-3 text-sm leading-5";

export const CERRAR =
  "-my-1 -mr-1.5 inline-flex size-8 min-h-0 flex-none items-center justify-center rounded-full bg-transparent p-0 text-ink/70 hover:bg-field hover:text-ink";
