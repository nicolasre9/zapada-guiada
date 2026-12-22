import { describe, expect, it } from "vitest";

import { crearAzar, tema } from "@/core";

import {
  abrir,
  actualizarPropia,
  borrarCancion,
  cambiarAcordes,
  guardarCancion,
  quitarPropia,
  renombrarPropia,
  reponerPropia,
  sorprender,
  type EstadoCanciones,
} from "./cancion";
import { HistorialDeCanciones, MAX_CAMBIOS } from "./historial";

const crear = () => {
  const E: EstadoCanciones = { song: tema(0), mis: [], bpm: tema(0).bpm };
  return { E, H: new HistorialDeCanciones() };
};
const ACORDES = ["2:m", "7:M", "0:M", "9:7"];

describe("deshacer en las canciones", () => {
  it("una canción sin guardar vuelve después de elegir otra", () => {
    const { E, H } = crear();
    cambiarAcordes(E.song, ACORDES);
    H.recordar(E);
    abrir(E, tema(1));
    expect(E.song.c).not.toEqual(ACORDES);
    expect(H.volver(E)).toBe(true);
    expect(E.song).toMatchObject({ c: ACORDES, id: "" });
    expect(H.hay).toBe(false);
    expect(H.volver(E)).toBe(false);
  });

  it("Otros acordes sobre una guardada: vuelven la abierta y la copia", () => {
    const { E, H } = crear();
    cambiarAcordes(E.song, ACORDES);
    guardarCancion(E, "Mía");
    H.recordar(E);
    sorprender(E.song, crearAzar(1));
    actualizarPropia(E);
    expect(E.mis[0].c).not.toEqual(ACORDES);
    H.volver(E);
    actualizarPropia(E);
    expect(E.song.c).toEqual(ACORDES);
    expect(E.mis[0].c).toEqual(ACORDES);
  });

  it("recupera la borrada y la reemplazada", () => {
    const { E, H } = crear();
    guardarCancion(E, "Uno");
    guardarCancion(E, "Dos");
    H.recordar(E);
    borrarCancion(E);
    H.volver(E);
    expect(E.mis.map((m) => m.n)).toEqual(["Uno", "Dos"]);
    expect(E.song.id).toBe("m1");
    abrir(E, tema(3));
    H.recordar(E);
    guardarCancion(E, "Uno");
    H.volver(E);
    expect(E.mis[0].c).toEqual(tema(0).c);
  });

  it("mover el tempo cuenta como un solo cambio", () => {
    const { E, H } = crear();
    const bpm = E.bpm;
    for (let k = 1; k < 9; k++) {
      H.recordar(E, "tempo");
      E.bpm = bpm + k;
    }
    H.volver(E);
    expect(E.bpm).toBe(bpm);
    expect(H.hay).toBe(false);
  });

  it(`recuerda hasta ${MAX_CAMBIOS} cambios`, () => {
    const { E, H } = crear();
    for (let k = 0; k < MAX_CAMBIOS + 10; k++) H.recordar(E);
    let n = 0;
    while (H.volver(E)) n++;
    expect(n).toBe(MAX_CAMBIOS);
  });

  it("borrar una propia que no está abierta no cambia cuál está abierta", () => {
    const { E } = crear();
    for (const n of ["A", "B", "C"]) guardarCancion(E, n);
    expect(E.song.id).toBe("m2");
    const q = quitarPropia(E, 0);
    expect(E.song.id).toBe("m1");
    expect(E.mis[1].n).toBe("C");
    reponerPropia(E, q);
    expect(E.song.id).toBe("m2");
    expect(E.mis.map((m) => m.n)).toEqual(["A", "B", "C"]);
    // la abierta queda sin guardar, y al volver es la misma
    const c = quitarPropia(E, 2);
    expect(E.song).toMatchObject({ id: "", n: "C" });
    reponerPropia(E, c);
    expect(E.song.id).toBe("m2");
  });

  it("si la borrada volvió, deshacer un cambio posterior no la borra", () => {
    const { E, H } = crear();
    guardarCancion(E, "A");
    guardarCancion(E, "B");
    H.recordar(E);
    const paso = H.ultimo;
    const q = quitarPropia(E, 0);
    H.recordar(E);
    cambiarAcordes(E.song, ACORDES);
    expect(H.reponer(paso, q)).toBe(true);
    reponerPropia(E, q);
    H.volver(E);
    expect(E.mis.map((m) => m.n)).toEqual(["A", "B"]);
    expect(E.song.id).toBe("m1");
    expect(H.hay).toBe(false);
    // ya no está: no se repone dos veces
    expect(H.reponer(paso, q)).toBe(false);
  });

  it("renombrar no repite nombres y alcanza a la abierta", () => {
    const { E } = crear();
    guardarCancion(E, "A");
    guardarCancion(E, "B");
    renombrarPropia(E, 1, "A");
    expect(E.mis.map((m) => m.n)).toEqual(["A", "A 2"]);
    expect(E.song.n).toBe("A 2");
  });
});
