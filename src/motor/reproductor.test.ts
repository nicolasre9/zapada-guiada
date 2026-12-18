import { describe, expect, it } from "vitest";

import { conSwing } from "@/audio";
import { insertarNota, tema, tomaVacia, type Toma } from "@/core";

import { Reproductor, type DependenciasReproductor } from "./reproductor";

/** Una toma de un compás con notas [comienzo, duración, cuerda, traste]. */
function toma(...l: [number, number, number, number][]): Toma {
  let t = tomaVacia({
    id: "t",
    n: "Toma 1",
    creada: 0,
    bpm: 60,
    acomp: "clic",
    cancion: tema(0),
    compases: 1,
  });
  for (const [b, d, s, f] of l) t = insertarNota(t, { b, d, s, f })!.toma;
  return t;
}

function crear(extra: Partial<DependenciasReproductor> = {}) {
  const punteos: { b: number; t: number }[] = [];
  const pasos: { k: number; t: number }[] = [];
  let bucle = false;
  const r = new Reproductor({
    puntear: (p, t) => punteos.push({ b: p.b, t }),
    acompanar: (k, t) => pasos.push({ k, t }),
    swing: (b) => b,
    bucle: () => bucle,
    ...extra,
  });
  return { r, punteos, pasos, repetir: (x: boolean) => (bucle = x) };
}

/** Programa n semicorcheas de sp segundos desde t = 0. */
const correr = (r: Reproductor, n: number, sp = 0.25) => {
  for (let i = 0; i < n; i++) r.programar(i * sp, sp);
};

describe("el reproductor de tomas", () => {
  it("toca cada púa en su semicorchea, con el acompañamiento", () => {
    const { r, punteos, pasos } = crear();
    r.empezar(toma([0, 4, 3, 5], [6, 2, 2, 5]));
    correr(r, 16);
    expect(punteos).toEqual([
      { b: 0, t: 0 },
      { b: 6, t: 1.5 },
    ]);
    expect(pasos.map((p) => p.k)).toEqual([...Array(16).keys()]);
  });

  it("sin repetir, termina después de la última semicorchea", () => {
    const { r, pasos } = crear();
    r.empezar(toma([0, 4, 3, 5]));
    correr(r, 20);
    expect(pasos).toHaveLength(16);
    expect(r.fin).toBe(4);
    expect(r.terminada(4)).toBe(false);
    expect(r.terminada(4.5)).toBe(true);
  });

  it("repitiendo, vuelve al principio", () => {
    const { r, punteos, repetir } = crear();
    repetir(true);
    r.empezar(toma([0, 4, 3, 5]));
    correr(r, 20);
    expect(r.fin).toBeNull();
    expect(punteos.map((p) => p.t)).toEqual([0, 4]);
  });

  it("sigue por dónde va lo que suena", () => {
    const { r } = crear();
    r.empezar(toma([0, 4, 3, 5]));
    expect(r.donde(0)).toBeNull();
    correr(r, 8);
    expect(r.donde(0.125)).toBeCloseTo(0.5);
    expect(r.donde(1.1)).toBeCloseTo(4.4);
    // después de lo programado se queda al final de la última
    expect(r.donde(10)).toBe(8);
  });

  it("con balanceo, la segunda corchea llega tarde", () => {
    const { r, pasos } = crear({ swing: conSwing });
    r.empezar(toma([0, 4, 3, 5]));
    correr(r, 4);
    expect(pasos[2].t).toBeCloseTo(conSwing(2) * 0.25);
  });

  it("parada no toca nada", () => {
    const { r, punteos, pasos } = crear();
    r.empezar(toma([0, 4, 3, 5]));
    r.parar();
    correr(r, 4);
    expect(punteos).toHaveLength(0);
    expect(pasos).toHaveLength(0);
    expect(r.toma).toBeNull();
  });

  it("si la toma se edita mientras suena, sigue con las notas nuevas", () => {
    const { r, punteos } = crear();
    const t = toma([0, 4, 3, 5]);
    r.empezar(t);
    correr(r, 4);
    r.cambiar({ ...toma([0, 4, 3, 5], [8, 4, 2, 5]), id: t.id });
    for (let i = 4; i < 12; i++) r.programar(i * 0.25, 0.25);
    expect(punteos.map((p) => p.b)).toEqual([0, 8]);
    // otra toma no la reemplaza
    r.cambiar({ ...toma([12, 4, 1, 0]), id: "otra" });
    expect(r.toma!.id).toBe(t.id);
  });
});
