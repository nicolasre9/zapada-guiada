import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { tema, tomaVacia, type Riff } from "@/core";

import {
  archivoDeUna,
  copiaDeUna,
  leerCopia,
  listaDeCreaciones,
  type Creacion,
  type TipoDeCreacion,
} from "./creaciones";
import type { FraseGuardada } from "./frases";
import {
  borrarCreacion,
  deshacerBorrado,
  renombrarCreacion,
  tiendaBorrada,
} from "./manejar";
import { acciones, registrarAcciones } from "./puente";
import { abrirToma, tiendaToma } from "./toma";
import { tiendaTomas } from "./tomas";
import { cambiar, tiendaZapada } from "./zapada";

const toma = (id: string, creada: number) =>
  tomaVacia({
    id,
    n: "Toma " + id,
    creada,
    bpm: 80,
    acomp: "clic",
    cancion: tema(1),
    compases: 1,
  });
const riff = (n: string, a: number) => ({
  n,
  r: {
    n: 1,
    a,
    d: "escala",
    b: 2,
    e: "sube",
    q: "limpio",
    ed: {},
    sg: 1,
  } as Riff,
});
const frase = (id: string, creada: number): FraseGuardada => ({
  id,
  n: "Frase " + id,
  creada,
  cancion: tema(0),
  bpm: 70,
  notas: [],
});

const S = () => tiendaZapada.getState();
const tomas = () => tiendaTomas.getState().lista;
const una = (tipo: TipoDeCreacion, clave: string): Creacion =>
  listaDeCreaciones(S(), tomas()).find(
    (c) => c.tipo == tipo && c.clave == clave,
  )!;

const antes = { ...acciones };
beforeEach(() => {
  tiendaTomas.setState({ lista: [toma("b", 2), toma("a", 1)] });
  cambiar({
    rfs: [riff("Uno", 1), riff("Dos", 2), riff("Tres", 3)],
    frs: [frase("y", 2), frase("x", 1)],
    mis: [{ ...tema(0), n: "Mía" }],
  });
  tiendaBorrada.setState({ borrada: null });
  abrirToma(null);
});
afterEach(() => registrarAcciones(antes));

describe("manejar las creaciones", () => {
  it("borra una toma (y la cierra) y la devuelve a su lugar", () => {
    abrirToma("b");
    borrarCreacion(una("toma", "b"));
    expect(tomas().map((t) => t.id)).toEqual(["a"]);
    expect(tiendaToma.getState().abierta).toBeNull();
    expect(tiendaBorrada.getState().borrada).toMatchObject({
      tipo: "toma",
      nombre: "Toma b",
    });
    deshacerBorrado();
    expect(tomas().map((t) => t.id)).toEqual(["b", "a"]);
    expect(tiendaBorrada.getState().borrada).toBeNull();
  });

  it("borra frases y riffs, y vuelven a su lugar", () => {
    borrarCreacion(una("frase", "x"));
    expect(S().frs.map((f) => f.id)).toEqual(["y"]);
    deshacerBorrado();
    expect(S().frs.map((f) => f.id)).toEqual(["y", "x"]);
    borrarCreacion(una("riff", "1"));
    expect(S().rfs.map((r) => r.n)).toEqual(["Uno", "Tres"]);
    // en el medio se guardó otro con ese nombre
    cambiar({ rfs: [...S().rfs, riff("Dos", 9)] });
    deshacerBorrado();
    expect(S().rfs.map((r) => r.n)).toEqual(["Uno", "Dos 2", "Tres", "Dos"]);
  });

  it("las canciones pasan por la sesión", () => {
    const reponer = vi.fn();
    const quitarCancion = vi.fn(() => reponer);
    const renombrarCancion = vi.fn();
    registrarAcciones({ quitarCancion, renombrarCancion });
    renombrarCreacion(una("cancion", "0"), "Otra");
    expect(renombrarCancion).toHaveBeenCalledWith(0, "Otra");
    borrarCreacion(una("cancion", "0"));
    expect(quitarCancion).toHaveBeenCalledWith(0);
    deshacerBorrado();
    expect(reponer).toHaveBeenCalledOnce();
  });

  it("renombra sin aceptar vacíos ni repetir nombres de riffs", () => {
    renombrarCreacion(una("toma", "a"), "  Buena ");
    renombrarCreacion(una("frase", "x"), " ");
    renombrarCreacion(una("riff", "0"), "Dos");
    expect(tomas()[1].n).toBe("Buena");
    expect(S().frs[1].n).toBe("Frase x");
    expect(S().rfs.map((r) => r.n)).toEqual(["Dos 2", "Dos", "Tres"]);
  });

  it("baja una sola, en un archivo que se puede cargar", () => {
    const c = copiaDeUna(S(), tomas(), { tipo: "riff", clave: "1" });
    expect(leerCopia(JSON.stringify(c))).toMatchObject({
      rfs: [{ n: "Dos" }],
      mis: [],
      frs: [],
      tomas: [],
    });
    const t = copiaDeUna(S(), tomas(), { tipo: "toma", clave: "a" });
    expect(t.tomas.map((x) => x.id)).toEqual(["a"]);
    expect(t.rfs).toEqual([]);
    expect(archivoDeUna("Toma 3 · Corazón")).toBe("toma-3-corazon.json");
    expect(archivoDeUna("···")).toBe("zapada-guiada.json");
  });
});
