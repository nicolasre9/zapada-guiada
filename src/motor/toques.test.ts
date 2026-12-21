import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NOTAS_SOSTENIDOS, TODAS_LAS_NOTAS, acorde, kind } from "@/core";

import { LoQueTocas, idDeNota, type DependenciasToques } from "./toques";

const Am = acorde("9:m");
const nota = (s: number, f: number) =>
  TODAS_LAS_NOTAS.find((n) => n.s == s && n.f == f)!;

const crear = (o: Partial<DependenciasToques> = {}) => {
  const log: string[] = [];
  const S = { mode: "libre", who: "turno", luces: "" };
  const T = {
    corriendo: false,
    marca: null as null | { tipo: "paso"; s: number; t: number; sp: number },
    grabadas: [] as { o: number; m: number; k: string }[],
  };
  const solo: number[] = [];
  const lt = new LoQueTocas({
    estado: () => S,
    tocada: T,
    acorde: () => Am,
    cifrado: () => "Am",
    mapa: (c) => TODAS_LAS_NOTAS.filter((n) => kind(n.m, c) == "r"),
    todas: TODAS_LAS_NOTAS,
    primerTraste: () => 0,
    ultimoTraste: () => 12,
    vale: () => true,
    nombres: NOTAS_SOSTENIDOS,
    ahora: () => Date.now() / 1000,
    horaDelAudio: () => Date.now() / 1000,
    registrarToque: (i, k) => log.push(`toque ${i} ${k}`),
    posicion: (t) => log.push("posicion " + t),
    texto: (t) => log.push("texto " + t),
    guardar: () => log.push("guardar"),
    redibujar: () => {},
    alTocarEnElSolo: (m) => solo.push(m),
    ...o,
  });
  return { lt, log, S, T, solo };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("lo que tocás", () => {
  it("tocar una nota la resalta un momento, la cuenta y la explica", () => {
    const { lt, log } = crear();
    const n = nota(3, 2); // La
    lt.tocar(n, false);
    expect(lt.resaltada).toBe(n.i);
    expect(lt.mia).toBe(idDeNota(n));
    expect(lt.ultima).toBe(n);
    expect(log[0]).toBe(`toque ${idDeNota(n)} r`);
    expect(log[1]).toBe("posicion 3ª cuerda, traste 2");
    expect(log.at(-1)).toMatch(/^texto La/);
    vi.advanceTimersByTime(420);
    expect(lt.resaltada).toBeNull();
  });

  it("fuera de los trastes a la vista no cuenta", () => {
    const { lt, log } = crear({ ultimoTraste: () => 5 });
    lt.nota(nota(1, 9));
    expect(lt.ultima).toBeNull();
    expect(log).toEqual([]);
  });

  it("tres notas y una pausa prenden una luz con el final de la frase", () => {
    const { lt, log, S } = crear();
    for (const f of [5, 7, 8]) lt.tocar(nota(1, f), false);
    vi.advanceTimersByTime(1900);
    expect(S.luces).toBe(kind(nota(1, 8).m, Am));
    expect(log).toContain("guardar");
    expect(log.at(-1)).toMatch(/^texto Frase de 3 notas/);
  });

  it("primera visita: la primera tensión explica la flecha coral, una sola vez", () => {
    const { lt, log, S } = crear();
    Object.assign(S, { pis: "" });
    lt.tocar(nota(1, 6), false); // La# sobre Am: tensión
    expect(log.at(-1)).toMatch(/flecha coral/);
    lt.tocar(nota(1, 6), false);
    expect(log.at(-1)).not.toMatch(/flecha coral/);
    expect((S as { pis?: string }).pis).toBe("t");
  });

  it("primera visita: la misión de Libre y la primera luz se festejan una vez", () => {
    const { lt, log, S } = crear();
    Object.assign(S, { pis: "" });
    for (const f of [8, 7, 5]) lt.tocar(nota(1, f), false); // termina en La
    vi.advanceTimersByTime(1900);
    expect(log.at(-1)).toMatch(/^texto ¡Misión cumplida! Frase de 3 notas/);
    expect(log.at(-1)).toMatch(/primera luz/);
    for (const f of [8, 7, 5]) lt.tocar(nota(1, f), false);
    vi.advanceTimersByTime(1900);
    expect(log.at(-1)).toMatch(
      /^texto Frase de 3 notas: cerró en reposo\. Se prendió una luz/,
    );
    expect((S as { pis?: string }).pis).toBe("ml");
  });

  it("dos notas no hacen frase", () => {
    const { lt, S } = crear();
    lt.tocar(nota(1, 5), false);
    lt.tocar(nota(1, 8), false);
    vi.advanceTimersByTime(2000);
    expect(S.luces).toBe("");
  });

  it("con la banda, graba en tu parte de la vuelta y no en la pregunta", () => {
    const { lt, T, S, solo } = crear();
    T.corriendo = true;
    S.mode = "preg";
    T.marca = { tipo: "paso", s: 10, t: Date.now() / 1000, sp: 0.1 };
    lt.tocar(nota(1, 5), false);
    expect(T.grabadas).toEqual([]);
    T.marca = { tipo: "paso", s: 64 + 40, t: Date.now() / 1000, sp: 0.1 };
    lt.tocar(nota(1, 5), false);
    expect(T.grabadas).toEqual([{ o: 40, m: 69, k: "r" }]);
    S.mode = "solo";
    S.who = "yo";
    T.marca = { tipo: "paso", s: 3, t: Date.now() / 1000, sp: 0.1 };
    lt.tocar(nota(1, 5), true); // con el micrófono cuenta un poco antes
    expect(T.grabadas.at(-1)!.o).toBeCloseTo(3 - 0.9);
    expect(solo).toEqual([69]);
  });

  it("el micrófono ubica la nota cerca de donde viene la mano", () => {
    const { lt } = crear();
    lt.tocar(nota(2, 10), false); // La, 2ª cuerda
    lt.oir(69 + 2); // Si: 1ª cuerda 7 o 2ª cuerda 12
    expect(lt.ultima).toMatchObject({ m: 71 });
    expect(lt.ultima!.f).toBeGreaterThanOrEqual(7);
  });

  it("una nota oída fuera de la vista se explica sin ubicarla", () => {
    const { lt, log } = crear({ ultimoTraste: () => 5 });
    lt.oir(76 + 7); // Si agudo: no entra hasta el traste 5
    expect(lt.ultima).toBeNull();
    expect(log.some((l) => l.startsWith("posicion"))).toBe(true);
  });

  it("un bend corrige la última nota grabada y el final de la frase", () => {
    const { lt, T, S, log } = crear();
    T.corriendo = true;
    T.marca = { tipo: "paso", s: 40, t: Date.now() / 1000, sp: 0.1 };
    for (const f of [5, 7, 8]) lt.tocar(nota(2, f), false);
    lt.oirBend(nota(2, 10).m);
    expect(T.grabadas.at(-1)).toMatchObject({ m: nota(2, 10).m });
    expect(log.some((l) => l.endsWith(", bend"))).toBe(true);
    vi.advanceTimersByTime(1900);
    expect(S.luces).toBe(kind(nota(2, 10).m, Am));
  });

  it("lo que toca la página cuenta una vez por nota, y no como tuya", () => {
    const { lt, log } = crear();
    lt.tocar(nota(1, 5), false);
    const x = {};
    lt.verSonando(x, nota(1, 8));
    lt.verSonando(x, nota(1, 8));
    expect(log.filter((l) => l.startsWith("toque"))).toHaveLength(2);
    expect(lt.mia).toBeNull();
  });
});
