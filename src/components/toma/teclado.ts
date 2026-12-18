/*
 * El teclado en el editor de tomas. Con una nota elegida: flechas para ir a
 * la vecina (con Mayúscula, correrla) y cambiar de cuerda, números para el
 * traste, H P S B V M para las técnicas, + y − para la duración y Supr para
 * borrarla. Con el cursor: flechas para moverlo y números para agregar una
 * nota en su cuerda. Ctrl+Z deshace y Ctrl+Y rehace; Esc pasa de la nota al
 * cursor y saca el cursor.
 */
import { MAX_TRASTE, borrarNota, duracionVecina } from "@/core";
import {
  agregarEnElCursor,
  deshacer,
  editarElegida,
  elegirNota,
  ponerCursor,
  ponerDuracion,
  rehacer,
  retocarTraste,
  tiendaToma,
  tomaAbierta,
} from "@/estado/toma";

import {
  alternarAdorno,
  alternarLlegada,
  alternarMarca,
  borrar,
  cambiarCuerda,
  cambiarLargo,
  elegirVecina,
  mover,
  ponerTraste,
} from "./editar";

export interface Tecla {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
}

/** Cuánto se espera la segunda cifra de un traste (ms). */
export const ESPERA_CIFRA = 900;

/**
 * La primera cifra de un traste que se está escribiendo: a qué nota fue
 * (null: a la elegida) y cuándo.
 */
let cifra: { texto: string; hora: number; i: number | null } | null = null;

/** Olvida la cifra a medio escribir (al cerrar el editor, en las pruebas). */
export const olvidarCifra = () => {
  cifra = null;
};

/** Hace lo que pide la tecla; devuelve si la usó (para no dejarla seguir). */
export function teclear(k: Tecla, ahora = Date.now()): boolean {
  const toma = tomaAbierta();
  if (!toma) return false;
  const key = k.key.length == 1 ? k.key.toLowerCase() : k.key;
  if (k.ctrl && key == "z") {
    if (k.shift) rehacer();
    else deshacer();
    return true;
  }
  if (k.ctrl && key == "y") {
    rehacer();
    return true;
  }
  if (k.ctrl || k.alt) return false;
  if (/^[0-9]$/.test(key)) return escribirCifra(+key, ahora);
  cifra = null;

  const { elegida, cursor, duracion } = tiendaToma.getState();
  const n = elegida == null ? undefined : toma.notas[elegida];
  if (key == "Escape") {
    if (n) ponerCursor({ b: n.b + n.d, s: n.s });
    else if (cursor) ponerCursor(null);
    else return false;
    return true;
  }

  if (n) {
    switch (key) {
      case "ArrowLeft":
      case "ArrowRight": {
        const dir = key == "ArrowLeft" ? -1 : 1;
        if (k.shift) mover(dir);
        else elegirVecina(dir);
        return true;
      }
      case "ArrowUp":
        cambiarCuerda(-1);
        return true;
      case "ArrowDown":
        cambiarCuerda(1);
        return true;
      case "+":
      case "=":
        cambiarLargo(1);
        return true;
      case "-":
        cambiarLargo(-1);
        return true;
      case "h":
      case "p":
      case "s":
        alternarLlegada(key);
        return true;
      case "b":
      case "v":
        alternarAdorno(key);
        return true;
      case "m":
        alternarMarca("mu");
        return true;
      case "Delete":
      case "Backspace":
        borrar();
        return true;
    }
    return false;
  }

  if (cursor) {
    const { b, s } = cursor;
    switch (key) {
      case "ArrowLeft":
      case "ArrowRight":
        ponerCursor({
          b: b + (key == "ArrowLeft" ? -1 : 1) * (k.shift ? 4 : 1),
          s,
        });
        return true;
      case "ArrowUp":
      case "ArrowDown":
        ponerCursor({ b, s: s + (key == "ArrowUp" ? -1 : 1) });
        return true;
      case "+":
      case "=":
      case "-":
        ponerDuracion(
          duracionVecina(duracion, key == "-" ? -1 : 1) ?? duracion,
        );
        return true;
      case "Backspace": {
        // borra la nota de la cuerda que termina antes del cursor y vuelve a ella
        const i = toma.notas.findLastIndex((o) => o.s == s && o.b < b);
        if (i < 0) return true;
        const o = toma.notas[i];
        elegirNota(i);
        if (editarElegida(borrarNota, "")) ponerCursor({ b: o.b, s });
        return true;
      }
    }
    return false;
  }

  // sin nada elegido: las flechas eligen la primera o la última nota
  if (key.startsWith("Arrow")) {
    if (toma.notas.length)
      elegirNota(key == "ArrowLeft" ? toma.notas.length - 1 : 0);
    else ponerCursor({ b: 0, s: 3 });
    return true;
  }
  return false;
}

/**
 * Una cifra del traste. Si llega enseguida después de otra y juntas son un
 * traste que existe (1 y 2: el 12), cambia la nota de la primera.
 */
function escribirCifra(x: number, ahora: number) {
  const { elegida, cursor } = tiendaToma.getState();
  const antes = cifra;
  cifra = null;
  if (antes && ahora - antes.hora < ESPERA_CIFRA && antes.texto != "0") {
    const f = Number(antes.texto + x);
    if (f <= MAX_TRASTE) {
      if (antes.i != null) retocarTraste(antes.i, f);
      else ponerTraste(f);
      return true;
    }
  }
  if (elegida != null) {
    if (ponerTraste(x)) cifra = { texto: String(x), hora: ahora, i: null };
    return true;
  }
  if (cursor) {
    const i = agregarEnElCursor(cursor.s, x);
    if (i != null) cifra = { texto: String(x), hora: ahora, i };
    return true;
  }
  return false;
}
