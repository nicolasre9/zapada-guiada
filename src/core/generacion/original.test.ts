// La generación del núcleo tiene que dar exactamente lo mismo que la app
// original con la misma semilla. Fixtures: scripts/fixtures-generacion.ts.
import { describe, expect, it } from "vitest";

import { ESCENARIOS, serializar } from "../../../scripts/escenarios-generacion";
import fixtures from "../__fixtures__/generacion.json";
import { crearAzar } from "../azar";
import { md } from "../teoria/notas";
import { Generador, TREPADAS } from "./generador";
import { armar, nuevoRiff, plano, type RemateId, type ToqueId } from "./riffs";
import type { Evento, EstadoGeneracion } from "./tipos";

type Resultado = Record<string, unknown>;

function correr(estado: EstadoGeneracion, semilla: number): Resultado {
  const g = new Generador(structuredClone(estado), crearAzar(1));
  const r: Resultado = {};
  g.actualizar();
  r.mapa = { MAPN: g.mapn.map((n) => n.i), LAD: g.lad, BC: g.bc, CF: g.cf };

  g.azar = crearAzar(semilla);
  let base: Evento[] = [];
  r.frases = Array.from({ length: 6 }, (_, R) =>
    g.conVentana(md(R * 4, g.compases), () => {
      if (R % 3 == 0) base = g.nuevaBase();
      const call = g.encaja(base, 0);
      const ans = [
        () => g.encaja(call, 2),
        () => g.respuestaQueCierra(call),
        () => g.nuevaRespuesta(),
      ][R % 3]();
      return { zz: g.zz, call: serializar(call), ans: serializar(ans) };
    }),
  );

  g.azar = crearAzar(semilla + 1);
  const SO = g.componerSolo();
  r.solo = {
    tr: TREPADAS.indexOf(g.tr),
    SO: SO.map((x) => ({
      sec: x.sec,
      j: x.j,
      bo: x.bo,
      P: x.P.map((n) => n.i),
      call: serializar(x.call),
      ans: serializar(x.ans),
    })),
  };

  g.azar = crearAzar(semilla + 2);
  r.riffs = Array.from({ length: 4 }, (_, i) => {
    const rf = nuevoRiff(g);
    if (i == 1)
      rf.e = (["sube", "baja", "calla", "quinta"] as RemateId[])[semilla % 4];
    if (i == 2) {
      rf.q = (["limpio", "mute", "quintas", "ligado"] as ToqueId[])[
        semilla % 4
      ];
      rf.ed = { 1: { d: 2 }, 3: { mu: 1 }, 5: { d: -3 } };
    }
    if (i == 3) rf.sg = 0;
    return {
      rf,
      plano: plano(g, rf),
      a0: serializar(armar(g, rf, 0)),
      a2: serializar(armar(g, rf, 2)),
    };
  });
  return r;
}

describe("generación igual a la app original", () => {
  it("los escenarios son los mismos que los de los fixtures", () => {
    expect(
      fixtures.escenarios.map((e) => ({
        semilla: e.semilla,
        estado: e.estado,
      })),
    ).toEqual(JSON.parse(JSON.stringify(ESCENARIOS)));
  });

  it.each(fixtures.escenarios.map((e, i) => [i, e] as const))(
    "escenario %i",
    (_, e) => {
      const r = JSON.parse(
        JSON.stringify(correr(e.estado as EstadoGeneracion, e.semilla)),
      );
      expect(r.mapa).toEqual(e.r.mapa);
      expect(r.frases).toEqual(e.r.frases);
      expect(r.solo).toEqual(e.r.solo);
      expect(r.riffs).toEqual(e.r.riffs);
    },
  );
});
