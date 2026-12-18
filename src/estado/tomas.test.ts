import { afterEach, describe, expect, it } from "vitest";

import { insertarNota, tema, tomaVacia, type Toma } from "@/core";

import {
  CLAVE_TOMAS,
  MAX_TOMAS,
  borrarToma,
  duplicarToma,
  guardarToma,
  hayLugar,
  iniciarTomas,
  leerTomas,
  nombreNuevo,
  renombrarToma,
  textoDeTomas,
  tiendaTomas,
  tomaGuardada,
} from "./tomas";

/** Un almacén en memoria con la forma de localStorage. */
function almacen(inicial?: string): Storage & { m: Map<string, string> } {
  const m = new Map<string, string>();
  if (inicial !== undefined) m.set(CLAVE_TOMAS, inicial);
  return {
    m,
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

const toma = (id: string, n = "Toma " + id): Toma =>
  insertarNota(
    tomaVacia({
      id,
      n,
      creada: 1,
      bpm: 80,
      acomp: "clic",
      cancion: tema(0),
      compases: 1,
    }),
    { b: 0, d: 4, s: 3, f: 7 },
  )!.toma;

let dejar = () => {};
afterEach(() => {
  dejar();
  tiendaTomas.setState({ lista: [], sinGuardar: false }, true);
});

describe("tomas guardadas", () => {
  it("lo que no se entiende queda como una lista vacía", () => {
    for (const x of [null, "", "{", "[]", '{"tomas":3}', '{"v":1}'])
      expect(leerTomas(x)).toEqual([]);
  });

  it("descarta las tomas rotas y las repetidas, una por una", () => {
    const a = toma("a");
    const texto = JSON.stringify({
      v: 1,
      tomas: [a, { ...toma("b"), bpm: -1 }, { ...a, n: "otra" }, toma("c")],
    });
    expect(leerTomas(texto).map((t) => t.id)).toEqual(["a", "c"]);
  });

  it("carga lo guardado y guarda cada cambio en su propia clave", () => {
    const A = almacen(textoDeTomas([toma("a")]));
    dejar = iniciarTomas(A);
    expect(tiendaTomas.getState().lista.map((t) => t.id)).toEqual(["a"]);

    guardarToma(toma("b"));
    expect(leerTomas(A.m.get(CLAVE_TOMAS)).map((t) => t.id)).toEqual([
      "b",
      "a",
    ]);
    expect(A.m.has("zapada")).toBe(false);
  });

  it("guardar una toma que ya estaba la reemplaza en su lugar", () => {
    dejar = iniciarTomas(almacen());
    guardarToma(toma("a"));
    guardarToma(toma("b"));
    guardarToma({ ...toma("a"), bpm: 120 });
    const l = tiendaTomas.getState().lista;
    expect(l.map((t) => t.id)).toEqual(["b", "a"]);
    expect(l[1].bpm).toBe(120);
  });

  it("renombrar, duplicar y borrar", () => {
    const A = almacen();
    dejar = iniciarTomas(A);
    guardarToma(toma("a"));
    renombrarToma("a", "  Solo en La  ");
    renombrarToma("a", "   ");
    expect(tomaGuardada("a")!.n).toBe("Solo en La");

    const c = duplicarToma("a", { id: "c", creada: 5 })!;
    expect(c).toMatchObject({ id: "c", creada: 5, n: "Solo en La (copia)" });
    expect(c.notas).toEqual(tomaGuardada("a")!.notas);
    expect(c.notas).not.toBe(tomaGuardada("a")!.notas);
    expect(duplicarToma("x")).toBeNull();

    borrarToma("a");
    expect(leerTomas(A.m.get(CLAVE_TOMAS)).map((t) => t.id)).toEqual(["c"]);
  });

  it("el nombre de una toma nueva no repite número aunque se borren", () => {
    dejar = iniciarTomas(almacen());
    expect(nombreNuevo("Vuelta a casa")).toBe("Toma 1 · Vuelta a casa");
    guardarToma(toma("a", "Toma 1 · Vuelta a casa"));
    guardarToma(toma("b", "Toma 2 · Vuelta a casa"));
    guardarToma(toma("c", "Mi solo"));
    borrarToma("a");
    expect(nombreNuevo("Niebla")).toBe("Toma 3 · Niebla");
  });

  it("si el almacén falla, se sigue sin guardar y se avisa", () => {
    const A = almacen();
    const setItem = A.setItem;
    A.setItem = () => {
      throw new Error("lleno");
    };
    dejar = iniciarTomas(A);
    expect(() => guardarToma(toma("a"))).not.toThrow();
    expect(tiendaTomas.getState().lista).toHaveLength(1);
    expect(tiendaTomas.getState().sinGuardar).toBe(true);
    // cuando vuelve a haber lugar, se guarda todo y el aviso se va
    A.setItem = setItem;
    guardarToma(toma("b"));
    expect(tiendaTomas.getState().sinGuardar).toBe(false);
    expect(leerTomas(A.m.get(CLAVE_TOMAS))).toHaveLength(2);
  });

  it("hay un tope de tomas: lleno, no se duplica", () => {
    tiendaTomas.setState({
      lista: Array.from({ length: MAX_TOMAS }, (_, i) => toma("t" + i)),
    });
    expect(hayLugar()).toBe(false);
    expect(duplicarToma("t0")).toBeNull();
    borrarToma("t0");
    expect(hayLugar()).toBe(true);
    expect(duplicarToma("t1")).not.toBeNull();
  });
});
