import { describe, expect, it } from "vitest";

import { atajoDe, espacioDeLaBanda } from "./teclas";

describe("los atajos de teclado", () => {
  it("una letra por acción, con o sin mayúscula", () => {
    expect(atajoDe({ key: "n" })).toBe("otra");
    expect(atajoDe({ key: "N" })).toBe("otra");
    expect(atajoDe({ key: "c" })).toBe("concentracion");
    expect(atajoDe({ key: "?" })).toBe("ayuda");
    expect(atajoDe({ key: "Escape" })).toBe("salir");
  });

  it("− y + cambian el tempo, también con = (teclados en inglés)", () => {
    expect(atajoDe({ key: "-" })).toBe("lento");
    expect(atajoDe({ key: "+" })).toBe("rapido");
    expect(atajoDe({ key: "=" })).toBe("rapido");
  });

  it("con Ctrl, Alt o Cmd no hay atajo (copiar, pegar, deshacer)", () => {
    expect(atajoDe({ key: "c", ctrlKey: true })).toBeNull();
    expect(atajoDe({ key: "n", metaKey: true })).toBeNull();
    expect(atajoDe({ key: "t", altKey: true })).toBeNull();
  });

  it("las demás teclas no hacen nada", () => {
    expect(atajoDe({ key: "x" })).toBeNull();
    expect(atajoDe({ key: "Enter" })).toBeNull();
    expect(atajoDe({ key: " " })).toBeNull();
  });
});

/** Un elemento de mentira: su etiqueta y si se apretó con el puntero. */
function elemento(tag: string, o: { puntero?: boolean } = {}) {
  return {
    matches: (sel: string) =>
      sel.split(",").some((s) => {
        s = s.trim();
        if (s == "[data-con-puntero]") return !!o.puntero;
        return s.split(/[[:]/)[0] == tag;
      }),
  };
}

describe("la barra espaciadora", () => {
  it("fuera de campos y botones, es de la banda", () => {
    expect(espacioDeLaBanda(elemento("body"))).toBe(true);
    expect(espacioDeLaBanda(elemento("div"))).toBe(true);
  });

  it("en un botón apretado con el mouse o el dedo, también (no lo vuelve a apretar)", () => {
    expect(espacioDeLaBanda(elemento("button", { puntero: true }))).toBe(true);
    expect(espacioDeLaBanda(elemento("summary", { puntero: true }))).toBe(true);
  });

  it("en un botón al que se llegó con Tab, lo activa", () => {
    expect(espacioDeLaBanda(elemento("button"))).toBe(false);
  });

  it("al escribir es un espacio, siempre", () => {
    expect(espacioDeLaBanda(elemento("input"))).toBe(false);
    expect(espacioDeLaBanda(elemento("textarea", { puntero: true }))).toBe(
      false,
    );
  });
});
