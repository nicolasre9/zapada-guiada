/*
 * Lo que se le puede hacer a la nota elegida de la toma abierta, con el
 * aviso de por qué no, si no se puede. Lo usan los botones del editor y el
 * teclado (src/components/toma/teclado).
 */
import {
  MAX_TRASTE,
  borrarNota,
  cambiarDuracion,
  cambiarTraste,
  cuerdaDe,
  duracionVecina,
  moverDeCuerda,
  moverEnElTiempo,
  ponerAdorno,
  ponerLlegada,
  ponerMarca,
  type Adorno,
  type Llegada,
  type NotaToma,
} from "@/core";
import {
  editarElegida,
  elegirNota,
  ponerCursor,
  ponerDuracion,
  tiendaToma,
  tomaAbierta,
} from "@/estado/toma";

export const NO_ENTRA =
  "No entra: pisaría otra nota en la misma cuerda o se saldría de la toma.";
export const PARA_LIGAR =
  "Para ligar, la nota de antes tiene que estar en la misma cuerda, pegada a esta y sin bend: el hammer-on sube, el pull-off baja y el slide cambia de traste.";

const avisar = (aviso: string) => {
  tiendaToma.setState({ aviso });
  return false;
};

/** La nota elegida, si hay. */
export function notaElegida(): NotaToma | undefined {
  const i = tiendaToma.getState().elegida;
  return i == null ? undefined : tomaAbierta()?.notas[i];
}

/** A la cuerda vecina (-1 más aguda, 1 más grave), sonando igual. */
export function cambiarCuerda(dir: 1 | -1) {
  const n = notaElegida();
  if (!n) return false;
  const s = n.s + dir;
  if (s < 1) return avisar("Ya está en la 1ª cuerda, la más aguda.");
  if (s > 6) return avisar("Ya está en la 6ª cuerda, la más grave.");
  return editarElegida(
    (t, i) => moverDeCuerda(t, i, dir),
    `En la ${cuerdaDe(s)} no entra: pisaría otra nota o haría falta un traste que no existe.`,
  );
}

export function ponerTraste(f: number) {
  if (f < 0) return avisar("Más abajo del traste 0 no hay.");
  if (f > MAX_TRASTE) return avisar(`El traste más alto es el ${MAX_TRASTE}.`);
  return editarElegida((t, i) => cambiarTraste(t, i, f), NO_ENTRA);
}

export function subirTraste(dir: 1 | -1) {
  const n = notaElegida();
  return !!n && ponerTraste(n.f + dir);
}

/** Pone la llegada, o la saca si ya la tenía. */
export function alternarLlegada(ll: Exclude<Llegada, "">) {
  const n = notaElegida();
  if (!n) return false;
  return ponerLlegadaDe(n.t == ll ? "" : ll);
}

export const ponerLlegadaDe = (ll: Llegada) =>
  editarElegida((t, i) => ponerLlegada(t, i, ll), PARA_LIGAR);

/** Pone el adorno, o lo saca si ya lo tenía. */
export function alternarAdorno(x: Exclude<Adorno, "">) {
  const n = notaElegida();
  if (!n) return false;
  return ponerAdornoDe(n.x == x ? "" : x);
}

export const ponerAdornoDe = (x: Adorno, sube?: number) =>
  editarElegida((t, i) => ponerAdorno(t, i, x, sube), NO_ENTRA);

export function alternarMarca(k: "pm" | "mu") {
  const n = notaElegida();
  if (!n) return false;
  return editarElegida((t, i) => ponerMarca(t, i, k, !n[k]), NO_ENTRA);
}

/** Más larga (1) o más corta (-1), de a una duración con nombre. */
export function cambiarLargo(dir: 1 | -1) {
  const n = notaElegida();
  if (!n) return false;
  const d = duracionVecina(n.d, dir);
  if (d == null)
    return avisar(
      dir > 0
        ? "Ya dura una redonda: es lo más largo."
        : "Ya es una semicorchea: es lo más corto.",
    );
  const ok = editarElegida((t, i) => cambiarDuracion(t, i, d), NO_ENTRA);
  // las que se agreguen después duran lo mismo
  if (ok) ponerDuracion(d);
  return ok;
}

/** Corre la nota una semicorchea antes (-1) o después (1). */
export const mover = (dir: 1 | -1) =>
  editarElegida((t, i) => moverEnElTiempo(t, i, dir), NO_ENTRA);

/** Borra la elegida y deja el cursor donde estaba, para poner otra. */
export function borrar() {
  const n = notaElegida();
  if (!n) return false;
  const ok = editarElegida(borrarNota, NO_ENTRA);
  if (ok) ponerCursor({ b: n.b, s: n.s });
  return ok;
}

/** Elige la nota de al lado (en el orden de la toma). */
export function elegirVecina(dir: 1 | -1) {
  const t = tomaAbierta();
  const i = tiendaToma.getState().elegida;
  if (!t || i == null || !t.notas.length) return false;
  elegirNota(Math.max(0, Math.min(t.notas.length - 1, i + dir)));
  return true;
}
