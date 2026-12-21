import { describe, expect, it } from "vitest";

import { atajoDe } from "./teclas";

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
