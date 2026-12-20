import { describe, expect, it } from "vitest";

import {
  GENEROS,
  crearAzar,
  desencontrados,
  propios,
  tema,
  tonoDe,
} from "@/core";

import {
  MAX_COMPASES,
  abrir,
  actualizarPropia,
  agregarCompas,
  borrarCancion,
  cancionNueva,
  cambiarAcordes,
  cambiarEscala,
  cambiarGenero,
  cambiarTono,
  guardarCancion,
  nombreDeCopia,
  pisaA,
  ponerAcorde,
  quitarCompas,
  sorprender,
  temaDe,
  transponer,
} from "./cancion";

describe("elegir y empezar canciones", () => {
  it("encuentra la canción de cada valor de la lista", () => {
    const mia = { ...tema(2), n: "Mía", id: "m0" };
    expect(temaDe("t1", [])).toEqual(tema(1));
    expect(temaDe("m0", [mia])).toBe(mia);
    for (const v of ["", "t", "m1", "t-1", "t9999", "x0", "t1.5"])
      expect(temaDe(v, [mia])).toBeUndefined();
  });

  it("una nueva: sin guardar, en la tónica, con el género y el tempo de antes", () => {
    const s = { ...tema(0), bpm: 90 };
    const n = cancionNueva(s);
    expect(n.id).toBe("");
    expect(n.c).toEqual(["9:m", "9:m", "9:m", "9:m"]);
    expect(n.v).toEqual([0, 0, 0, 0]);
    expect(n.a).toBe(1);
    expect(n.k).toEqual(tonoDe(n.c));
    expect(n.g).toBe(s.g);
    expect(n.bpm).toBe(90);
  });
});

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
    expect(E.song).toMatchObject({ a: 0, k: { r: 4, mo: "menor" } });
    // los acordes van con el tono: Fmaj7 G Am Am, de La a Mi
    expect(E.song.c).toEqual(["0:j", "2:M", "4:m", "4:m"]);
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

  it("un tono completo no mueve los acordes: solo dice en cuál están", () => {
    const E = estado();
    const c = [...E.song.c];
    cambiarTono(E.song, { r: 0, mo: "mayor" });
    expect(E.song).toMatchObject({ a: 0, c, k: { r: 0, mo: "mayor" } });
  });

  it("si no coincidían, al elegir un tono quedan coincidiendo", () => {
    const E = estado();
    E.song.k = { r: 8, mo: "menor" };
    expect(desencontrados(E.song.c, E.song.k)).toBe(true);
    cambiarTono(E.song, 2);
    expect(E.song.k).toEqual({ r: 2, mo: "menor" });
    expect(desencontrados(E.song.c, E.song.k)).toBe(false);
  });

  it("cambiar los acordes de a uno lleva la guitarra al tono nuevo", () => {
    for (let t = 0; t < 8; t++) {
      const s = tema(t);
      // la misma canción tres semitonos arriba, acorde por acorde
      const otra = s.c.map((x) => {
        const [r, q] = x.split(":");
        return ((+r + 3) % 12) + ":" + q;
      });
      otra.forEach((id, i) => ponerAcorde(s, i, id, () => [1, 2]));
      expect(s.c).toEqual(otra);
      expect(s.k, s.n).toEqual(tonoDe(otra));
      expect(desencontrados(s.c, s.k), s.n).toBe(false);
    }
  });

  it("si el tono lo elegiste vos, cambiar un acorde lo respeta", () => {
    const E = estado();
    cambiarTono(E.song, { r: 0, mo: "mayor" });
    ponerAcorde(E.song, 0, "2:m", () => [1]);
    expect(E.song).toMatchObject({ a: 0, k: { r: 0, mo: "mayor" } });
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

  it("sabe cuándo guardar pisaría a otra, y propone un nombre libre", () => {
    const E = estado();
    expect(pisaA(E, "")).toBeNull();
    guardarCancion(E, "Mi canción");
    // la misma que está abierta no cuenta
    expect(pisaA(E, "Mi canción")).toBeNull();
    abrir(E, tema(1));
    expect(pisaA(E, "  ")).toBe("Mi canción");
    expect(pisaA(E, "Otra")).toBeNull();
    expect(nombreDeCopia(E.mis, "Mi canción")).toBe("Mi canción 2");
    guardarCancion(E, "Mi canción 2");
    expect(nombreDeCopia(E.mis, "")).toBe("Mi canción 3");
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
