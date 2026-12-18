import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { insertarNota, tema, tomaVacia, type Toma } from "@/core";
import {
  abrirToma,
  elegirNota,
  ponerCursor,
  tiendaToma,
  tomaAbierta,
} from "@/estado/toma";
import { guardarToma, tiendaTomas } from "@/estado/tomas";

import { ESPERA_CIFRA, olvidarCifra, teclear, type Tecla } from "./teclado";

/** Una toma de dos compases: Do (3ª cuerda, 5) y Re (3ª, 7), negras. */
function toma(): Toma {
  let t = tomaVacia({
    id: "a",
    n: "Toma 1",
    creada: 1,
    bpm: 80,
    acomp: "clic",
    cancion: tema(0),
    compases: 2,
  });
  t = insertarNota(t, { b: 0, d: 4, s: 3, f: 5 })!.toma;
  return insertarNota(t, { b: 4, d: 4, s: 3, f: 7 })!.toma;
}

const inicial = tiendaToma.getState();
beforeEach(() => {
  guardarToma(toma());
  abrirToma("a");
});
afterEach(() => {
  olvidarCifra();
  tiendaTomas.setState({ lista: [], sinGuardar: false }, true);
  tiendaToma.setState(inicial, true);
});

let reloj = 0;
/** Aprieta teclas, cada una un rato después de la anterior. */
const apretar = (...l: (string | Tecla)[]) =>
  l.map((k) => {
    reloj += 100;
    return teclear(typeof k == "string" ? { key: k } : k, reloj);
  });
const notas = () => tomaAbierta()!.notas;
const estado = () => tiendaToma.getState();

describe("el teclado del editor", () => {
  it("las flechas eligen notas y cambian de cuerda sin cambiar el sonido", () => {
    apretar("ArrowRight");
    expect(estado().elegida).toBe(0);
    apretar("ArrowRight", "ArrowRight");
    expect(estado().elegida).toBe(1);
    apretar("ArrowLeft", "ArrowDown");
    expect(notas()[0]).toMatchObject({ s: 4, f: 10 });
    apretar({ key: "ArrowRight", shift: true });
    expect(notas()[0].b).toBe(1);
  });

  it("los números cambian el traste, de una o dos cifras", () => {
    elegirNota(1);
    apretar("9");
    expect(notas()[1].f).toBe(9);
    apretar("1", "2");
    expect(notas()[1].f).toBe(12);
    // si la segunda tarda, es otro traste
    apretar("3");
    reloj += ESPERA_CIFRA;
    apretar("4");
    expect(notas()[1].f).toBe(4);
    // 3 y 5 no son un traste: queda el 5
    apretar("3", "5");
    expect(notas()[1].f).toBe(5);
  });

  it("las letras ponen y sacan técnicas", () => {
    elegirNota(1);
    apretar("h");
    expect(notas()[1].t).toBe("h");
    apretar("H");
    expect(notas()[1].t).toBe("");
    // un pull-off tiene que bajar: no se puede, y avisa
    apretar("p");
    expect(notas()[1].t).toBe("");
    expect(estado().aviso).toMatch(/ligar/);
    apretar("b");
    expect(notas()[1].x).toBe("b");
    apretar("v");
    expect(notas()[1].x).toBe("v");
    apretar("m");
    expect(notas()[1].mu).toBe(true);
  });

  it("+ y − cambian la duración de a una con nombre", () => {
    elegirNota(1);
    apretar("+");
    expect(notas()[1].d).toBe(6);
    apretar("-", "-");
    expect(notas()[1].d).toBe(3);
    // la primera no puede crecer: pisaría a la segunda
    elegirNota(0);
    apretar("+");
    expect(notas()[0].d).toBe(4);
    expect(estado().aviso).toMatch(/No entra/);
  });

  it("Supr borra y deja el cursor donde estaba; Ctrl+Z la devuelve", () => {
    elegirNota(1);
    apretar("Delete");
    expect(notas()).toHaveLength(1);
    expect(estado().cursor).toEqual({ b: 4, s: 3 });
    apretar({ key: "z", ctrl: true });
    expect(notas()).toHaveLength(2);
    apretar({ key: "y", ctrl: true });
    expect(notas()).toHaveLength(1);
  });

  it("con el cursor, los números agregan notas una detrás de otra", () => {
    ponerCursor({ b: 8, s: 2 });
    apretar("5");
    reloj += ESPERA_CIFRA;
    apretar("1", "0");
    expect(
      notas()
        .slice(2)
        .map((n) => [n.b, n.s, n.f]),
    ).toEqual([
      [8, 2, 5],
      [12, 2, 10],
    ]);
    expect(estado().cursor).toEqual({ b: 16, s: 2 });
    // la tecla de borrar saca la última y vuelve el cursor
    apretar("Backspace");
    expect(notas()).toHaveLength(3);
    expect(estado().cursor).toEqual({ b: 12, s: 2 });
  });

  it("las flechas mueven el cursor; Esc pasa de la nota al cursor y lo saca", () => {
    ponerCursor({ b: 8, s: 2 });
    apretar("ArrowUp", { key: "ArrowRight", shift: true }, "ArrowLeft");
    expect(estado().cursor).toEqual({ b: 11, s: 1 });
    apretar("-");
    expect(estado().duracion).toBe(3);
    elegirNota(0);
    apretar("Escape");
    expect(estado()).toMatchObject({ elegida: null, cursor: { b: 4, s: 3 } });
    apretar("Escape");
    expect(estado().cursor).toBeNull();
    expect(apretar("Escape")).toEqual([false]);
  });

  it("deja pasar lo que no es suyo", () => {
    expect(apretar("q", "Enter", " ")).toEqual([false, false, false]);
    elegirNota(0);
    expect(apretar({ key: "c", ctrl: true }, "Tab")).toEqual([false, false]);
  });
});
