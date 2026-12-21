import { describe, expect, it } from "vitest";

import { textoDe, tiendaPantalla } from "@/estado/pantalla";

import { tarjetaDe } from "./Bienvenida";
import { avance } from "./Cabecera";
import { cuentaDeConsigna, faseDe } from "./SobreElMastil";

describe("cabecera y barra", () => {
  it("la barrita de cada compás avanza con la vuelta", () => {
    expect(avance(-1, 0)).toBe(0);
    expect(avance(8, 0)).toBe(0.5);
    expect(avance(8, 1)).toBe(0);
    expect(avance(40, 1)).toBe(1);
    expect(avance(40, 2)).toBe(0.5);
  });

  it("la sesión escribe los textos como si fueran elementos", () => {
    const t = textoDe("texto");
    t.textContent = "Hola";
    expect(tiendaPantalla.getState().texto).toBe("Hola");
    t.textContent += ", ¿todo bien?";
    expect(t.textContent).toBe("Hola, ¿todo bien?");
    textoDe("tocar").textContent = 3;
    expect(tiendaPantalla.getState().tocar).toBe("3");
  });
});

describe("fase de la vuelta", () => {
  it("en Frases: dos compases escuchás y dos tocás", () => {
    expect(faseDe("preg", "turno", -1)).toBeNull();
    expect(faseDe("preg", "turno", 0)).toEqual({ tuya: false, compas: 1 });
    expect(faseDe("preg", "turno", 20)).toEqual({ tuya: false, compas: 2 });
    expect(faseDe("preg", "turno", 32)).toEqual({ tuya: true, compas: 1 });
    expect(faseDe("preg", "turno", 63)).toEqual({ tuya: true, compas: 2 });
  });
  it("en el solo solo hay turnos si se turnan", () => {
    expect(faseDe("solo", "turno", 40)).toEqual({ tuya: true, compas: 1 });
    expect(faseDe("solo", "yo", 40)).toBeNull();
    expect(faseDe("libre", "turno", 40)).toBeNull();
  });
});

describe("cuenta de la consigna en Libre", () => {
  it("dice cuántos compases faltan para la próxima", () => {
    expect(cuentaDeConsigna(2, -1)).toBe("");
    expect(cuentaDeConsigna(2, 0)).toBe("Otra en 8 compases");
    expect(cuentaDeConsigna(2, 40)).toBe("Otra en 6 compases");
    expect(cuentaDeConsigna(1, 32)).toBe("Otra en 2 compases");
    expect(cuentaDeConsigna(1, 50)).toBe("Otra en el próximo compás");
    expect(cuentaDeConsigna(1, 63.9)).toBe("Otra en el próximo compás");
  });
});

describe("la tarjeta de la primera visita", () => {
  const base = {
    bv: false,
    vis: "",
    modo: "libre",
    corriendo: false,
    foco: false,
  };
  it("primero la bienvenida, después la línea de cada modo nuevo", () => {
    expect(tarjetaDe(base)).toBe("bienvenida");
    expect(tarjetaDe({ ...base, bv: true })).toBe("modo");
    expect(tarjetaDe({ ...base, bv: true, vis: "l" })).toBeNull();
    expect(tarjetaDe({ ...base, bv: true, vis: "l", modo: "solo" })).toBe(
      "modo",
    );
  });

  it("no aparece con la banda sonando, en concentración ni en el editor", () => {
    expect(tarjetaDe({ ...base, corriendo: true })).toBeNull();
    expect(tarjetaDe({ ...base, foco: true })).toBeNull();
    expect(tarjetaDe({ ...base, bv: true, modo: "base" })).toBeNull();
  });
});
