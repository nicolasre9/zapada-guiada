import { describe, expect, it } from "vitest";

import { crearAzar, tema } from "@/core";

import {
  abrir,
  actualizarPropia,
  borrarCancion,
  cambiarAcordes,
  guardarCancion,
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
});
