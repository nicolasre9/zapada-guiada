import { beforeEach, describe, expect, it } from "vitest";

import { hz } from "@/audio";

import * as af from "./afinador";
import { tiendaMicrofono } from "./microfono";
import { tiendaZapada } from "./zapada";

// La 5ª cuerda (La, MIDI 45) con un desvío en cents.
const la = (cents: number) => ({ f: hz(45 + cents / 100), c: 0.95 });

/** Oye la misma nota varias veces, a 50 ms una de otra. */
function oirVarias(y: { f: number; c: number }, desde: number, n = 6) {
  for (let k = 0; k < n; k++) af.oir(y, desde + k * 0.05);
  return desde + n * 0.05;
}

describe("afinador", () => {
  beforeEach(() => {
    tiendaMicrofono.setState({ puede: true });
    tiendaZapada.setState({ afin: "est" });
    af.cambioDeAfinacion(false);
    af.abrir();
  });

  it("reconoce la cuerda y dice si está baja o alta", () => {
    oirVarias(la(-30), 10);
    let s = af.tiendaAfinador.getState();
    expect(s.nota).toBe("La");
    expect(s.cuerda).toBe(5);
    expect(s.mensaje).toBe("Está baja: apretá la clavija");
    expect(s.aguja).toBeLessThan(0);
    oirVarias(la(30), 20);
    s = af.tiendaAfinador.getState();
    expect(s.mensaje).toBe("Está alta: aflojá la clavija");
    expect(s.aguja).toBeGreaterThan(0);
  });

  it("una cuerda afinada un rato queda lista", () => {
    oirVarias(la(1), 30, 25);
    const s = af.tiendaAfinador.getState();
    expect(s.mensaje).toBe("Afinada");
    expect(s.afinada).toBe(true);
    expect(s.listas).toEqual([4]);
  });

  it("muy lejos, dice qué nota suena", () => {
    oirVarias({ f: hz(48), c: 0.95 }, 40);
    // Do queda a dos semitonos de Re, la cuerda más cercana
    expect(af.tiendaAfinador.getState().mensaje).toBe(
      "Suena Do: está muy baja",
    );
  });

  it("al elegir una cuerda suena la referencia y queda fija", () => {
    expect(af.elegirCuerda(5, 50)).toBe(40);
    expect(af.tiendaAfinador.getState().fija).toBe(5);
    expect(af.tiendaAfinador.getState().mensaje).toBe("Sonando la referencia…");
    // mientras suena la referencia no escucha
    af.oir(la(0), 51);
    expect(af.tiendaAfinador.getState().cuerda).toBeNull();
    // tocarla de nuevo la suelta
    expect(af.elegirCuerda(5, 60)).toBeNull();
    expect(af.tiendaAfinador.getState().fija).toBeNull();
  });

  it("en Drop D la 6ª es Re", () => {
    tiendaZapada.setState({ afin: "drop" });
    expect(af.alturas()[5]).toBe(38);
  });
});
