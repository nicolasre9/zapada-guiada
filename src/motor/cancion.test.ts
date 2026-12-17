import { describe, expect, it } from "vitest";

import { GENEROS, crearAzar, propios, tema, tonoDe } from "@/core";

import {
  MAX_COMPASES,
  abrir,
  actualizarPropia,
  agregarCompas,
  borrarCancion,
  cambiarAcordes,
  cambiarEscala,
  cambiarGenero,
  cambiarTono,
  guardarCancion,
  ponerAcorde,
  quitarCompas,
  sorprender,
  transponer,
} from "./cancion";

const estado = () => {
  const E = { song: tema(0), mis: [] as ReturnType<typeof tema>[], bpm: 90 };
  abrir(E, tema(0));
  return E;
};

describe("los cambios de la canción", () => {
  it("abrir copia la canción y su tempo", () => {
    const E = estado();
    const t = tema(2);
    abrir(E, t);
    expect(E.song).toEqual(t);
    expect(E.song).not.toBe(t);
    expect(E.bpm).toBe(t.bpm);
  });

  it("al cambiar un tema de la lista pasa a ser una versión propia", () => {
    const E = estado();
    const n = E.song.n;
    transponer(E.song, 2);
    expect(E.song).toMatchObject({ n: n + " (mía)", id: "", t: "" });
    transponer(E.song, 1);
    expect(E.song.n).toBe(n + " (mía)");
  });

  it("acordes nuevos: tono detectado y versiones de los compases que quedan", () => {
    const E = estado();
    E.song.v = E.song.c.map(() => 1);
    const c = [E.song.c[0], "8:M", "1:m"];
    cambiarAcordes(E.song, c);
    expect(E.song).toMatchObject({ n: "Mi canción", c, a: 1, v: [1, 0, 0] });
    expect(E.song.k).toEqual(tonoDe(c));
  });

  it("tono, escala y transponer", () => {
    const E = estado();
    cambiarTono(E.song, 4);
    expect(E.song).toMatchObject({ a: 0, k: { r: 4 } });
    cambiarEscala(E.song, "dorico");
    expect(E.song.k).toEqual({ r: 4, mo: "dorico" });
    const antes = [...E.song.c];
    transponer(E.song, -5);
    expect(E.song.k.r).toBe(11);
    expect(E.song.c[0]).toBe(
      ((+antes[0].split(":")[0] + 7) % 12) + ":" + antes[0].split(":")[1],
    );
    cambiarTono(E.song, "a");
    expect(E.song.a).toBe(1);
    expect(E.song.k).toEqual(tonoDe(E.song.c));
  });

  it("otro género: su patrón y su tempo", () => {
    const E = estado();
    E.song.p = "X...";
    cambiarGenero(E, "blues");
    expect(E.song).toMatchObject({
      g: "blues",
      p: null,
      bpm: GENEROS.blues.bpm,
    });
    expect(E.bpm).toBe(GENEROS.blues.bpm);
  });

  it("compás por compás", () => {
    const E = estado();
    const n = E.song.c.length;
    expect(agregarCompas(E.song, 0)).toBe(true);
    expect(E.song.c.length).toBe(n + 1);
    expect(E.song.c[1]).toBe(E.song.c[0]);
    ponerAcorde(E.song, 1, "2:m", () => [1]);
    expect(E.song.c[1]).toBe("2:m");
    expect(E.song.v[1]).toBe(0);
    expect(quitarCompas(E.song, 1)).toBe(true);
    expect(E.song.c.length).toBe(n);
    E.song.c = ["9:m"];
    E.song.v = [0];
    expect(quitarCompas(E.song, 0)).toBe(false);
    E.song.c = Array(MAX_COMPASES).fill("9:m");
    expect(agregarCompas(E.song, 0)).toBe(false);
  });

  it("guardar, actualizar y borrar las propias", () => {
    const E = estado();
    expect(guardarCancion(E, "  ")).toBe("Mi canción");
    expect(E.song.id).toBe("m0");
    guardarCancion(E, "Otra");
    expect(E.mis.map((m) => m.n)).toEqual(["Mi canción", "Otra"]);
    // el mismo nombre la reemplaza
    E.bpm = 120;
    guardarCancion(E, "Otra");
    expect(E.mis).toHaveLength(2);
    expect(E.mis[1].bpm).toBe(120);
    E.song.c = ["0:M"];
    actualizarPropia(E);
    expect(E.mis[1].c).toEqual(["0:M"]);
    expect(E.mis[1]).not.toBe(E.song);
    borrarCancion(E);
    expect(E.mis.map((m) => m.n)).toEqual(["Mi canción"]);
    expect(E.song.id).toBe("");
  });

  it("sorprendeme: cuatro acordes del tono, que empiezan en casa", () => {
    for (let k = 0; k < 30; k++) {
      const E = estado();
      const antes = E.song.c.join();
      sorprender(E.song, crearAzar(k));
      const c = E.song.c;
      expect(c).toHaveLength(4);
      expect(c.join()).not.toBe(antes);
      expect(c).toContain(propios(E.song.k)[0]);
      expect(new Set(c).size).toBeGreaterThanOrEqual(3);
      expect(c[3]).not.toBe(c[0]);
      for (const x of c) expect(propios(E.song.k)).toContain(x);
    }
  });
});
