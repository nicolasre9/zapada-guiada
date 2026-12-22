import { describe, expect, it } from "vitest";

import { crearAzar } from "../azar";
import { tema } from "../datos";
import { Generador } from "./generador";
import { TODAS_LAS_NOTAS } from "./mastil";
import { armar, nuevoRiff, raizDelRiff, type Riff } from "./riffs";

/** Un riff con la nota `id` cambiada por n, como lo hace la sesión. */
function conOtra(
  g: Generador,
  rf: Riff,
  id: number,
  n: { m: number; s: number },
): Riff {
  const e = armar(g, rf, 0).find((x) => x.id == id)!;
  const [raiz] = raizDelRiff(g, rf, g.acordeEn(e.b >> 4));
  return { ...rf, ed: { ...rf.ed, [id]: { iv: n.m - raiz, s: n.s } } };
}

describe("reemplazar una nota del riff", () => {
  for (const [i, sg] of [
    [0, 1],
    [1, 0],
    [2, 1],
  ] as const)
    it(`cae justo donde se tocó (canción ${i}, sigue los acordes: ${sg})`, () => {
      const song = tema(i);
      const g = new Generador(
        { song, bpm: song.bpm, riff: null, lvl: 1, zona: "todo" } as never,
        crearAzar(5),
      );
      const rf = { ...nuevoRiff(g), sg };
      const antes = armar(g, rf, 0);
      for (const e of antes) {
        const escala = g.escalaSobre(g.acordeEn(e.b >> 4));
        for (const n of TODAS_LAS_NOTAS.filter((x) => escala.has(x.m % 12))) {
          const x = armar(g, conOtra(g, rf, e.id, n), 0);
          expect(x[antes.indexOf(e)].n).toMatchObject({ s: n.s, f: n.f });
          // las demás no se mueven
          expect(x.filter((y) => y.id != e.id).map((y) => y.n)).toEqual(
            antes.filter((y) => y.id != e.id).map((y) => y.n),
          );
        }
      }
    });

  it("después se corre por las notas de la escala", () => {
    const song = tema(0);
    const g = new Generador(
      { song, bpm: song.bpm, riff: null, lvl: 1, zona: "todo" } as never,
      crearAzar(5),
    );
    const rf = nuevoRiff(g);
    const escala = g.escalaSobre(g.acordeEn(0));
    const n = TODAS_LAS_NOTAS.find(
      (x) => x.s == 4 && x.f > 4 && escala.has(x.m % 12),
    )!;
    const r = conOtra(g, rf, 0, n);
    r.ed[0].d = 1;
    const { m } = armar(g, r, 0)[0].n;
    expect(m).toBeGreaterThan(n.m);
    expect(m - n.m).toBeLessThan(4);
    expect(escala.has(m % 12)).toBe(true);
  });
});
