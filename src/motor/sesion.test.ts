import { describe, expect, it } from "vitest";

describe("la sesión", () => {
  // importarla compila buena parte del proyecto: en frío tarda
  it("carga y exporta iniciarZapada()", { timeout: 30_000 }, async () => {
    const m = await import("./sesion");
    expect(typeof m.iniciarZapada).toBe("function");
  });
});
