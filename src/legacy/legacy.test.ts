import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { legacyMarkup } from "./markup";

const script = readFileSync(
  fileURLToPath(new URL("./app.js", import.meta.url)),
  "utf8",
);

const idsEnMarcado = new Set(
  [...legacyMarkup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]),
);

describe("app original montada en Next", () => {
  // importar app.js compila buena parte del proyecto: en frío tarda
  it("el módulo carga y exporta iniciar()", { timeout: 30_000 }, async () => {
    const app = await import("./app.js");
    expect(typeof app.iniciar).toBe("function");
  });

  it("cada elemento que el script busca con $('id') existe en el marcado", () => {
    const ids = new Set(
      [...script.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1]),
    );
    // Elementos que el propio script crea dentro de innerHTML (no están en el marcado inicial).
    const creadosPorScript = new Set(
      [...script.matchAll(/\sid="([A-Za-z0-9_-]+)"/g)].map((m) => m[1]),
    );
    const faltan = [...ids].filter(
      (id) => !idsEnMarcado.has(id) && !creadosPorScript.has(id),
    );
    expect(faltan).toEqual([]);
  });

  it("el marcado no trae estilos ni scripts sueltos", () => {
    expect(legacyMarkup).not.toMatch(/<style|<script/);
  });
});
