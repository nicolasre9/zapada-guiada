import { describe, expect, it } from "vitest";

import type { Riff } from "@/core";

import { EditorDeRiff } from "./fabrica";

const riff = (): Riff =>
  ({
    n: 1,
    a: 7,
    d: "sube",
    b: 3,
    e: "casa",
    q: "suelto",
    ed: {},
    sg: 1,
  }) as never;
const crear = () => {
  const E = { riff: riff(), rfs: [] as { n: string; r: Riff }[] };
  return { E, ER: new EditorDeRiff(() => E) };
};

describe("la fábrica de riffs", () => {
  it("cambiar una pieza borra las ediciones; el toque las conserva", () => {
    const { E, ER } = crear();
    E.riff.ed = { 2: { d: 1 } };
    ER.elegida = 2;
    ER.cambiar((r) => (r.q = "apagado" as never), true);
    expect(E.riff.ed).toEqual({ 2: { d: 1 } });
    expect(ER.elegida).toBe(2);
    ER.cambiar((r) => (r.a = 9));
    expect(E.riff.ed).toEqual({});
    expect(ER.elegida).toBeNull();
  });

  it("vuelve a los anteriores, hasta 30", () => {
    const { E, ER } = crear();
    expect(ER.hayAnterior).toBe(false);
    expect(ER.volver()).toBe(false);
    for (let i = 0; i < 40; i++) ER.cambiar((r) => (r.a = i));
    let k = 0;
    while (ER.volver()) k++;
    expect(k).toBe(30);
    expect(E.riff.a).toBe(9);
  });

  it("edita la nota elegida: más aguda o grave (hasta 8) y en silencio", () => {
    const { E, ER } = crear();
    ER.moverNota(1);
    expect(E.riff.ed).toEqual({});
    ER.elegir(4);
    for (let i = 0; i < 12; i++) ER.moverNota(1);
    ER.silenciarNota();
    expect(E.riff.ed[4]).toEqual({ d: 8, mu: 1 });
    ER.silenciarNota();
    expect(E.riff.ed[4].mu).toBe(0);
    ER.elegir(4);
    expect(ER.elegida).toBeNull();
  });

  it("reemplaza la elegida por otra nota, que después se puede mover", () => {
    const { E, ER } = crear();
    expect(ER.reemplazarNota(5, 4)).toBe(false);
    ER.elegir(4);
    ER.moverNota(2);
    ER.silenciarNota();
    ER.reemplazarNota(5, 4);
    expect(E.riff.ed[4]).toEqual({ iv: 5, s: 4 });
    ER.moverNota(-1);
    expect(E.riff.ed[4]).toEqual({ iv: 5, s: 4, d: -1 });
    ER.volver();
    ER.volver();
    expect(E.riff.ed[4]).toEqual({ d: 2, mu: 1 });
  });

  it("guarda, abre y borra riffs", () => {
    const { E, ER } = crear();
    expect(ER.guardar()).toBe("Riff 1");
    expect(ER.guardar()).toBe("Riff 2");
    E.rfs.splice(0, 1);
    expect(ER.guardar()).toBe("Riff 1");
    expect(ER.nombreLibre()).toBe("Riff 3");
    expect(ER.guardar("  Bajo  ")).toBe("Bajo");
    expect(ER.guardar("Bajo")).toBe("Bajo 2");
    expect(ER.guardar("Riff 1")).toBe("Riff 1 2");
    E.rfs.splice(3);
    E.riff.a = 99;
    expect(ER.abrirGuardado(0)).toBe(true);
    expect(E.riff.a).toBe(7);
    expect(E.riff).not.toBe(E.rfs[0].r);
    expect(ER.abrirGuardado(9)).toBe(false);
    ER.volver();
    expect(E.riff.a).toBe(99);
    // los dos guardados son iguales al que se abre: se borran los dos
    ER.abrirGuardado(0);
    ER.borrarGuardado();
    expect(E.rfs).toHaveLength(0);
  });

  it("deshace el último borrado, sin perder lo guardado después", () => {
    const { E, ER } = crear();
    ER.guardar();
    ER.cambiar((r) => (r.a = 50));
    ER.guardar();
    expect(ER.deshacerBorrado()).toBe(false);
    ER.borrarGuardado();
    expect(E.rfs.map((x) => x.n)).toEqual(["Riff 1"]);
    ER.cambiar((r) => (r.a = 51));
    expect(ER.guardar()).toBe("Riff 3");
    expect(ER.deshacerBorrado()).toBe(true);
    expect(E.rfs.map((x) => [x.n, x.r.a])).toEqual([
      ["Riff 1", 7],
      ["Riff 2", 50],
      ["Riff 3", 51],
    ]);
    expect(ER.deshacerBorrado()).toBe(false);
  });
});
