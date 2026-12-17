import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { legacyMarkup } from "./markup";

const script = readFileSync(
  fileURLToPath(new URL("../motor/sesion.ts", import.meta.url)),
  "utf8",
);

const idsEnMarcado = new Set(
  [...legacyMarkup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]),
);

describe("la sesión montada sobre el marcado original", () => {
  // importar la sesión compila buena parte del proyecto: en frío tarda
  it(
    "el módulo carga y exporta iniciarZapada()",
    { timeout: 30_000 },
    async () => {
      const m = await import("@/motor/sesion");
      expect(typeof m.iniciarZapada).toBe("function");
    },
  );

  it("cada elemento que busca por id existe en el marcado", () => {
    const ids = [
      ...script.matchAll(/getElementById\("([A-Za-z0-9_-]+)"\)/g),
    ].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => !idsEnMarcado.has(id))).toEqual([]);
  });

  it("el marcado no trae estilos ni scripts sueltos", () => {
    expect(legacyMarkup).not.toMatch(/<style|<script/);
  });
});
