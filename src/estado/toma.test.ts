import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  borrarNota,
  cambiarTraste,
  insertarNota,
  tema,
  tomaVacia,
  type Toma,
} from "@/core";

import {
  MAX_HISTORIAL,
  abrirToma,
  agregarEnElCursor,
  deshacer,
  editar,
  editarElegida,
  elegirNota,
  ponerCursor,
  ponerDuracion,
  rehacer,
  retocarTraste,
  tiendaToma,
  tomaAbierta,
} from "./toma";
import { guardarToma, tiendaTomas } from "./tomas";

/** Una toma de un compás con una nota en la 3ª cuerda, traste 7. */
const toma = (): Toma =>
  insertarNota(
    tomaVacia({
      id: "a",
      n: "Toma 1",
      creada: 1,
      bpm: 80,
      acomp: "clic",
      cancion: tema(0),
      compases: 1,
    }),
    { b: 0, d: 4, s: 3, f: 7 },
  )!.toma;

const inicial = tiendaToma.getState();
beforeEach(() => {
  guardarToma(toma());
  abrirToma("a");
});
afterEach(() => {
  tiendaTomas.setState({ lista: [], sinGuardar: false }, true);
  tiendaToma.setState(inicial, true);
});

const estado = () => tiendaToma.getState();
const notas = () => tomaAbierta()!.notas;

describe("el editor de tomas", () => {
  it("un cambio se guarda solo y deja elegida la nota", () => {
    elegirNota(0);
    expect(editarElegida((t, i) => cambiarTraste(t, i, 9), "no")).toBe(true);
    expect(notas()[0].f).toBe(9);
    expect(estado().elegida).toBe(0);
    expect(estado().atras).toHaveLength(1);
  });

  it("lo que no se puede deja un aviso y no cambia nada", () => {
    elegirNota(0);
    expect(editarElegida((t, i) => cambiarTraste(t, i, 40), "No existe.")).toBe(
      false,
    );
    expect(estado().aviso).toBe("No existe.");
    expect(notas()[0].f).toBe(7);
    expect(estado().atras).toHaveLength(0);
  });

  it("sin nota elegida no se edita", () => {
    expect(editarElegida((t, i) => cambiarTraste(t, i, 9), "no")).toBe(false);
    expect(notas()[0].f).toBe(7);
  });

  it("deshace y rehace", () => {
    elegirNota(0);
    editarElegida((t, i) => cambiarTraste(t, i, 9), "no");
    editarElegida((t, i) => cambiarTraste(t, i, 10), "no");
    expect(deshacer()).toBe(true);
    expect(notas()[0].f).toBe(9);
    expect(deshacer()).toBe(true);
    expect(notas()[0].f).toBe(7);
    expect(deshacer()).toBe(false);
    expect(rehacer()).toBe(true);
    expect(notas()[0].f).toBe(9);
    // un cambio nuevo borra lo que se podía rehacer
    editarElegida((t, i) => cambiarTraste(t, i, 5), "no");
    expect(estado().adelante).toHaveLength(0);
    expect(rehacer()).toBe(false);
  });

  it("después de borrar, no queda nada elegido", () => {
    elegirNota(0);
    editarElegida(borrarNota, "no");
    expect(notas()).toHaveLength(0);
    expect(estado().elegida).toBeNull();
    deshacer();
    expect(notas()).toHaveLength(1);
  });

  it("el historial tiene un tope", () => {
    elegirNota(0);
    for (let k = 0; k < MAX_HISTORIAL + 5; k++)
      editarElegida((t, i) => cambiarTraste(t, i, k % 2 ? 8 : 9), "no");
    expect(estado().atras).toHaveLength(MAX_HISTORIAL);
  });

  it("al abrir otra toma, el editor empieza de cero", () => {
    elegirNota(0);
    editarElegida((t, i) => cambiarTraste(t, i, 9), "no");
    abrirToma("a");
    expect(estado()).toMatchObject({ elegida: null, cursor: null, atras: [] });
  });

  it("el cursor y la nota elegida no van juntos", () => {
    elegirNota(0);
    ponerCursor({ b: 5.4, s: 9 });
    expect(estado()).toMatchObject({ elegida: null, cursor: { b: 5, s: 6 } });
    elegirNota(0);
    expect(estado().cursor).toBeNull();
    // el cursor no pasa del final de la toma
    ponerCursor({ b: 99, s: 1 });
    expect(estado().cursor!.b).toBe(16);
  });

  it("agrega en el cursor y lo corre al final de la nota", () => {
    ponerCursor({ b: 4, s: 3 });
    expect(agregarEnElCursor(2, 5)).toBe(1);
    expect(notas()[1]).toMatchObject({ b: 4, d: 4, s: 2, f: 5, de: "yo" });
    // se sigue agregando: el cursor pasa al final y no queda nada elegido
    expect(estado().cursor).toEqual({ b: 8, s: 2 });
    expect(estado().elegida).toBeNull();
  });

  it("la segunda cifra del traste retoca la nota recién agregada", () => {
    ponerCursor({ b: 4, s: 2 });
    const i = agregarEnElCursor(2, 1)!;
    expect(retocarTraste(i, 12)).toBe(true);
    expect(notas()[i].f).toBe(12);
    expect(estado().cursor).toEqual({ b: 8, s: 2 });
    expect(retocarTraste(i, 40)).toBe(false);
    expect(estado().aviso).toMatch(/no existe/);
  });

  it("la nota nueva no pisa a la que sigue en la cuerda", () => {
    editar((t) => insertarNota(t, { b: 6, d: 2, s: 2, f: 3 }), "no");
    ponerDuracion(8);
    ponerCursor({ b: 4, s: 2 });
    agregarEnElCursor(2, 5);
    expect(notas().find((n) => n.b == 4)!.d).toBe(2);
  });

  it("corta la nota que sonaba en la cuerda, en un solo cambio", () => {
    ponerCursor({ b: 2, s: 3 });
    expect(agregarEnElCursor(3, 9)).toBe(1);
    expect(notas().map((n) => [n.b, n.d, n.f])).toEqual([
      [0, 2, 7],
      [2, 4, 9],
    ]);
    deshacer();
    expect(notas().map((n) => [n.b, n.d, n.f])).toEqual([[0, 4, 7]]);
  });

  it("si la nota de la cuerda empieza en el cursor, la reemplaza", () => {
    ponerCursor({ b: 0, s: 3 });
    agregarEnElCursor(3, 9);
    expect(notas().map((n) => [n.b, n.d, n.f])).toEqual([[0, 4, 9]]);
  });

  it("al final de la toma, la alarga", () => {
    ponerCursor({ b: 16, s: 1 });
    agregarEnElCursor(1, 3);
    expect(tomaAbierta()!.compases).toBe(2);
  });

  it("sin cursor no agrega", () => {
    expect(agregarEnElCursor(1, 3)).toBeNull();
    ponerCursor({ b: 4, s: 1 });
    expect(agregarEnElCursor(1, 30)).toBeNull();
  });
});
