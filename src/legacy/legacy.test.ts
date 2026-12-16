import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { legacyMarkup } from "./markup";

const script = readFileSync(
  fileURLToPath(new URL("../../public/legacy/zapada.js", import.meta.url)),
  "utf8",
);

const idsEnMarcado = new Set(
  [...legacyMarkup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]),
);

describe("app original montada en Next", () => {
  it("el script es JavaScript válido", () => {
    expect(() => new Function(script)).not.toThrow();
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
