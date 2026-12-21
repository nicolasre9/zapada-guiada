import { describe, expect, it } from "vitest";

import { extremo, laDelTab, vecina } from "./navegar";

// un mapa chico: cuerda 2 trastes 5 y 8, cuerda 3 traste 7, cuerda 5 traste 5
const n = (i: number, s: number, f: number, activa = false) => ({
  i,
  s,
  f,
  activa,
});
const MAPA = [n(1, 2, 5), n(2, 2, 8), n(3, 3, 7), n(4, 5, 5)];

describe("el mástil con las flechas", () => {
  it("derecha e izquierda siguen en la cuerda", () => {
    expect(vecina(MAPA, MAPA[0], "derecha")?.i).toBe(2);
    expect(vecina(MAPA, MAPA[1], "izquierda")?.i).toBe(1);
  });

  it("sin más notas en la cuerda, va al traste más cercano en otra", () => {
    expect(vecina(MAPA, MAPA[2], "derecha")?.i).toBe(2);
    expect(vecina(MAPA, MAPA[0], "izquierda")).toBeUndefined();
  });

  it("para un zurdo, izquierda y derecha se dan vuelta", () => {
    expect(vecina(MAPA, MAPA[0], "izquierda", true)?.i).toBe(2);
    expect(extremo(MAPA, MAPA[0], true, true)?.i).toBe(1);
  });

  it("arriba y abajo cambian a la cuerda más cercana", () => {
    // abajo es hacia la 6ª: de la 2ª a la 3ª, saltando lo que no hay
    expect(vecina(MAPA, MAPA[0], "abajo")?.i).toBe(3);
    expect(vecina(MAPA, MAPA[2], "abajo")?.i).toBe(4);
    expect(vecina(MAPA, MAPA[3], "arriba")?.i).toBe(3);
    expect(vecina(MAPA, MAPA[0], "arriba")).toBeUndefined();
  });

  it("Inicio y Fin van a las puntas de la cuerda", () => {
    expect(extremo(MAPA, MAPA[1], false)?.i).toBe(1);
    expect(extremo(MAPA, MAPA[0], true)?.i).toBe(2);
  });

  it("el Tab entra por la última enfocada, la que suena o una del medio", () => {
    expect(laDelTab(MAPA, 2)?.i).toBe(2);
    expect(laDelTab([...MAPA, n(9, 1, 3, true)], 99)?.i).toBe(9);
    expect(laDelTab(MAPA, null, [4])?.i).toBe(4);
    expect(laDelTab(MAPA, null)?.i).toBe(3);
  });
});
