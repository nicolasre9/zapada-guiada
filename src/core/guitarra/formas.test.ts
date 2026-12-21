import { describe, expect, it } from "vitest";

import { CALIDADES, notacionDe, type CalidadId } from "../teoria";
import { forma, formaORespaldo, versiones } from "./formas";

const TODOS = Array.from({ length: 12 }, (_, r) =>
  (Object.keys(CALIDADES) as CalidadId[]).map((q) => `${r}:${q}`),
).flat();

describe("digitaciones", () => {
  it("todo acorde que se puede escribir tiene una forma para tocarlo", () => {
    const sin = TODOS.filter((id) => !formaORespaldo(id));
    expect(sin).toEqual([]);
  });

  it("ningún acorde rompe versiones() (antes Cmaj7#11 dejaba la app sin cargar)", () => {
    const { cifrado } = notacionDe({ r: 0, mo: "mayor" }, "c");
    const full = [0, 2, 4, 5, 7, 9, 11];
    for (const id of TODOS)
      expect(() => versiones(id, full, cifrado), id).not.toThrow();
  });

  it("Cmaj7#11 se llama así pero se toca como Cmaj7", () => {
    const [v] = versiones(
      "0:jl",
      [0, 2, 4, 6, 7, 9, 11],
      notacionDe({ r: 0, mo: "mayor" }, "c").cifrado,
    );
    expect(v[0]).toBe("Cmaj7#11");
    expect([v[1], v[2]]).toEqual(forma("0:j"));
  });

  it("La menor abierta", () => {
    expect(forma("9:m")).toEqual([
      [-1, 0, 2, 2, 1, 0],
      [0, 0, 2, 3, 1, 0],
    ]);
  });
});
