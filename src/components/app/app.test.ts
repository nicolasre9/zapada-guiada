import { describe, expect, it } from "vitest";

import { textoDe, tiendaPantalla } from "@/estado/pantalla";

import { avance } from "./Cabecera";

describe("cabecera y barra", () => {
  it("la barrita de cada compás avanza con la vuelta", () => {
    expect(avance(-1, 0)).toBe(0);
    expect(avance(8, 0)).toBe(0.5);
    expect(avance(8, 1)).toBe(0);
    expect(avance(40, 1)).toBe(1);
    expect(avance(40, 2)).toBe(0.5);
  });

  it("la app original escribe los textos como si fueran elementos", () => {
    const t = textoDe("texto");
    t.textContent = "Hola";
    expect(tiendaPantalla.getState().texto).toBe("Hola");
    t.textContent += ", ¿todo bien?";
    expect(t.textContent).toBe("Hola, ¿todo bien?");
    textoDe("tocar").textContent = 3;
    expect(tiendaPantalla.getState().tocar).toBe("3");
  });
});
