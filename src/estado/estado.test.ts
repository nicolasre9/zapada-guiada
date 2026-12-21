import { describe, expect, it } from "vitest";

import { tema } from "@/core";

import { registrarToque, tiendaMastil } from "./mastil";
import {
  cerrarBienvenida,
  cerrarEditor,
  editarCancion,
  iniciarEstado,
  marcarVisto,
  migrar,
  porDefecto,
  publicar,
  tiendaZapada,
  verBienvenida,
  yaVisto,
} from "./zapada";

/** Un almacén en memoria con la forma de localStorage. */
function almacen(inicial?: unknown): Storage {
  const m = new Map<string, string>();
  if (inicial !== undefined)
    m.set(
      "zapada",
      typeof inicial == "string" ? inicial : JSON.stringify(inicial),
    );
  return {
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

describe("primera visita", () => {
  it("sin nada guardado, hay bienvenida", () => {
    const S = migrar(null);
    expect(S.bv).toBe(false);
    expect(S.vis).toBe("");
    expect(S.pis).toBe("");
  });

  it("quien ya usaba la app no la ve", () => {
    const S = migrar(JSON.stringify({ v2: 1, mode: "preg" }));
    expect(S.bv).toBe(true);
    expect(S.vis).toBe("lpsr");
    expect(S.pis).toBe("tlm");
  });

  it("lo que ya se vio se respeta", () => {
    const S = migrar(JSON.stringify({ v2: 1, bv: false, vis: "l", pis: "t" }));
    expect(S.bv).toBe(false);
    expect(S.vis).toBe("l");
    expect(S.pis).toBe("t");
  });

  it("cerrar la bienvenida con un modo entra en él; verla de nuevo la reabre", () => {
    tiendaZapada.setState(porDefecto(), true);
    cerrarBienvenida("riff");
    expect(tiendaZapada.getState()).toMatchObject({ bv: true, mode: "riff" });
    marcarVisto("riff");
    marcarVisto("riff");
    expect(tiendaZapada.getState().vis).toBe("r");
    expect(yaVisto("r", "riff")).toBe(true);
    expect(yaVisto("r", "libre")).toBe(false);
    verBienvenida();
    expect(tiendaZapada.getState()).toMatchObject({
      bv: false,
      vis: "",
      mode: "riff",
    });
  });
});

describe("migrar lo guardado", () => {
  it("sin nada guardado, usa los valores por defecto", () => {
    expect(migrar(null)).toEqual(porDefecto());
    expect(migrar("no es json")).toEqual(porDefecto());
    expect(migrar("[1,2]")).toEqual(porDefecto());
  });

  it("por defecto el mástil va acostado, con enlaces renovados y todos los efectos", () => {
    const s = porDefecto();
    expect(s.mv).toBe("acostada");
    expect(s.enl).toBe("renovados");
    expect(s.fx).toEqual({ onda: true, salto: true, brillo: true });
  });

  it("la vista de las tomas: por compases, salvo que se haya elegido corrida", () => {
    expect(porDefecto().tv).toBe("compases");
    const v = (tv: unknown) => migrar(JSON.stringify({ v2: 1, v3: 1, tv })).tv;
    expect(v("corrida")).toBe("corrida");
    expect(v("otra")).toBe("compases");
  });

  it("completa lo que falta y mezcla los objetos anidados", () => {
    const s = migrar(
      JSON.stringify({ v2: 1, v3: 1, vol: { l: 10 }, fx: { salto: false } }),
    );
    expect(s.vol).toEqual({ ...porDefecto().vol, l: 10 });
    expect(s.fx).toEqual({ onda: true, salto: false, brillo: true });
  });

  it("descarta valores que no existen", () => {
    const s = migrar(
      JSON.stringify({
        v2: 1,
        v3: 1,
        mv: "torcida",
        enl: "otros",
        ran: "poco",
        zona: "9",
        lab: "color",
        flo: "si",
        ley: 0,
      }),
    );
    expect(s.mv).toBe("acostada");
    expect(s.enl).toBe("renovados");
    expect(s.ran).toBe("todo");
    expect(s.zona).toBe("todo");
    expect(s.lab).toBe("nota");
    expect(s.flo).toBe(true);
    expect(migrar(JSON.stringify({ v2: 1, lab: "dedo" })).lab).toBe("dedo");
    expect(migrar(JSON.stringify({ v2: 1, flo: false })).flo).toBe(false);
    expect(s.ley).toBe(true);
    expect(migrar("{}").ley).toBe(true);
    expect(migrar(JSON.stringify({ v2: 1, ley: false })).ley).toBe(false);
    expect(migrar("{}").cns).toBe(true);
    expect(migrar(JSON.stringify({ v2: 1, cns: false })).cns).toBe(false);
  });

  it("el editor de la canción ya no es un modo: se vuelve al de antes", () => {
    expect(porDefecto().ant).toBe("libre");
    // quien tenía guardado el modo Canción sigue en el editor y vuelve a Libre
    const viejo = migrar(JSON.stringify({ v2: 1, v3: 1, mode: "base" }));
    expect(viejo.mode).toBe("base");
    expect(viejo.ant).toBe("libre");
    const s = migrar(JSON.stringify({ v2: 1, mode: "base", ant: "solo" }));
    expect(s.ant).toBe("solo");
    expect(migrar(JSON.stringify({ v2: 1, ant: "base" })).ant).toBe("libre");
  });

  it("editar y volver conserva el modo", () => {
    tiendaZapada.setState({ ...porDefecto(), mode: "riff" }, true);
    editarCancion();
    expect(tiendaZapada.getState()).toMatchObject({
      mode: "base",
      ant: "riff",
    });
    // abrirlo de nuevo no pisa el modo al que se vuelve
    editarCancion();
    expect(tiendaZapada.getState().ant).toBe("riff");
    cerrarEditor();
    expect(tiendaZapada.getState().mode).toBe("riff");
    cerrarEditor();
    expect(tiendaZapada.getState().mode).toBe("riff");
  });

  it("de antes de v2 vuelve al modo libre, y de antes de v3 corre la zona", () => {
    const s = migrar(JSON.stringify({ mode: "solo", zona: "2" }));
    expect(s.mode).toBe("libre");
    expect(s.zona).toBe("3");
    expect(s.v3).toBe(1);
  });

  it("guarda varias zonas en orden y descarta las que no existen", () => {
    const v = { v2: 1, v3: 1 };
    expect(migrar(JSON.stringify({ ...v, zona: "4,3" })).zona).toBe("3,4");
    expect(migrar(JSON.stringify({ ...v, zona: "3,9" })).zona).toBe("3");
    expect(migrar(JSON.stringify({ ...v, zona: "x" })).zona).toBe("todo");
  });

  it("convierte la progresión fija de la primera versión en una canción", () => {
    const s = migrar(JSON.stringify({ prog: "niebla", bpm: 80 }));
    expect(s.song).toEqual({ ...tema(1), bpm: 80 });
    expect(s.bpm).toBe(80);
    expect(s).not.toHaveProperty("prog");
    const mia = migrar(
      JSON.stringify({
        prog: "mia",
        mia: { c: ["Am", "F", "C", "G"], v: [0, 0, 0, 0], p: null },
      }),
    );
    expect(mia.song.n).toBe("Mi base");
    expect(mia.song.c).toHaveLength(4);
  });

  it("una canción rota se cambia por la primera", () => {
    const rota = { ...tema(2), c: ["0:nada"] };
    expect(migrar(JSON.stringify({ v2: 1, song: rota })).song).toEqual(tema(0));
    const bien = { ...tema(3), bpm: 101 };
    const s = migrar(JSON.stringify({ v2: 1, song: bien }));
    expect(s.song).toEqual(bien);
    expect(s.bpm).toBe(101);
  });
});

describe("store de la app", () => {
  it("carga lo guardado y guarda cada cambio que se publica", () => {
    const a = almacen({ v2: 1, v3: 1, mv: "profunda", luces: "rc" });
    const s = iniciarEstado(a);
    expect(s.mv).toBe("profunda");
    expect(tiendaZapada.getState().luces).toBe("rc");

    const copia = structuredClone(s);
    copia.left = true;
    publicar(copia);
    expect(tiendaZapada.getState().left).toBe(true);
    expect(JSON.parse(a.getItem("zapada")!).left).toBe(true);
    // lo publicado es una copia: cambiar el original no cambia el store
    copia.left = false;
    expect(tiendaZapada.getState().left).toBe(true);
  });
});

describe("store del mástil", () => {
  it("guarda los últimos 14 toques, del más viejo al más nuevo", () => {
    tiendaMastil.setState({ toques: [] });
    for (let i = 0; i < 20; i++) registrarToque(i, "r");
    const l = tiendaMastil.getState().toques;
    expect(l).toHaveLength(14);
    expect(l[0].i).toBe(6);
    expect(l[13].i).toBe(19);
    expect(l[13].t).toBeGreaterThanOrEqual(l[0].t);
  });
});
