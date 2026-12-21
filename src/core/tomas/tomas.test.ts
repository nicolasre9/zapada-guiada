import { describe, expect, it } from "vitest";

import { tema } from "../datos/temas";
import {
  acordeDelCompas,
  alturaDe,
  notaDeLaApp,
  paraSonar,
  sonidoDe,
  type NotaDeLaApp,
} from "./conversion";
import {
  borrarNota,
  cambiarDuracion,
  cambiarTraste,
  insertarNota,
  llegadaPosible,
  moverDeCuerda,
  moverEnElTiempo,
  ponerAdorno,
  ponerCompases,
  ponerLlegada,
  ponerMarca,
  tomaVacia,
  type Edicion,
} from "./edicion";
import { leerToma } from "./esquema";
import { formasDeLaCancion } from "./acordes";
import { punteos, punteosPorSemicorchea } from "./reproduccion";
import {
  describirNota,
  duracionVecina,
  enNumeros,
  lugarEnLaToma,
  nombreDeDuracion,
} from "./textos";
import { MAX_COMPASES, type NotaToma, type Toma } from "./tipos";

const vacia = (compases = 2) =>
  tomaVacia({
    id: "t1",
    n: "Toma 1",
    creada: 1700000000000,
    bpm: 90,
    acomp: "banda",
    cancion: tema(0),
    compases,
  });

/** Una toma con estas notas: [comienzo, duración, cuerda, traste]. */
function con(...l: [number, number, number, number][]): Toma {
  let t = vacia();
  for (const [b, d, s, f] of l) t = insertarNota(t, { b, d, s, f })!.toma;
  return t;
}

/** El resultado de una edición que tiene que poder hacerse. */
const ok = (r: Edicion | null) => {
  expect(r).not.toBeNull();
  return r!;
};

describe("conversión", () => {
  it("la altura sale de la cuerda y el traste", () => {
    expect(alturaDe(1, 0)).toBe(64);
    expect(alturaDe(3, 7)).toBe(62);
    expect(alturaDe(6, 5)).toBe(45);
  });

  it("un bend suena un tono arriba, salvo que diga otra cosa", () => {
    const n: NotaToma = { b: 0, d: 4, s: 3, f: 7, t: "", x: "b", de: "yo" };
    expect(sonidoDe(n)).toBe(64);
    expect(sonidoDe({ ...n, sube: 1 })).toBe(63);
    expect(sonidoDe({ ...n, x: "v" })).toBe(62);
  });

  it("pasa una nota de la app a la toma", () => {
    const e: NotaDeLaApp = {
      d: 2.6,
      n: { s: 3, f: 7, m: 62 },
      m: 63,
      t: "h",
      x: "b",
      pm: 1,
      mu: 0,
    };
    expect(notaDeLaApp(e, 5, "pagina")).toEqual({
      b: 5,
      d: 3,
      s: 3,
      f: 7,
      t: "h",
      x: "b",
      sube: 1,
      pm: true,
      de: "pagina",
    });
    // el bend común no se anota; lo que no se entiende se descarta
    const comun = notaDeLaApp({ ...e, m: 64, t: "z", d: 0.2 }, 0, "yo");
    expect(comun.sube).toBeUndefined();
    expect(comun.t).toBe("");
    expect(comun.d).toBe(1);
  });

  it("arma lo que necesita el motor de sonido", () => {
    let t = con([0, 4, 3, 7]);
    t = ok(ponerAdorno(t, 0, "b")).toma;
    t = ok(ponerMarca(t, 0, "pm", true)).toma;
    expect(paraSonar(t)).toEqual([
      {
        b: 0,
        d: 4,
        m: 64,
        n: { s: 3, f: 7, m: 62 },
        t: "",
        x: "b",
        pm: true,
        ok: 1,
      },
    ]);
  });
});

describe("acordes de la toma", () => {
  it("siguen la canción desde el compás en que empieza, en vuelta", () => {
    const t = { ...vacia(), desde: 2 };
    const c = t.cancion.c;
    expect(acordeDelCompas(t, 0)).toBe(c[2 % c.length]);
    expect(acordeDelCompas(t, c.length)).toBe(c[2 % c.length]);
    expect(acordeDelCompas(t, 1)).toBe(c[3 % c.length]);
  });
});

describe("formas de los acordes", () => {
  it("cada compás con la forma elegida y su nombre", () => {
    const c = tema(0);
    const simple = formasDeLaCancion({ ...c, v: c.c.map(() => 0) }, "c");
    const atmosfera = formasDeLaCancion({ ...c, v: c.c.map(() => 1) }, "c");
    expect(simple).toHaveLength(c.c.length);
    expect(simple[0][1]).toHaveLength(6);
    // con atmósfera cambia al menos un nombre (si el acorde la tiene)
    expect(atmosfera.map((v) => v[0]).join()).not.toBe(
      simple.map((v) => v[0]).join(),
    );
  });
});

describe("esquema", () => {
  it("una toma va y vuelve igual por JSON", () => {
    let t = con([0, 2, 3, 5], [2, 2, 3, 7], [4, 4, 2, 5]);
    t = ok(ponerLlegada(t, 1, "h")).toma;
    t = ok(ponerAdorno(t, 2, "b", 1)).toma;
    expect(leerToma(JSON.parse(JSON.stringify(t)))).toEqual(t);
  });

  it("ordena las notas y descarta las claves de más", () => {
    const t = con([0, 2, 3, 5], [4, 2, 2, 5]);
    const x = { ...t, sobra: 1, notas: [...t.notas].reverse() };
    expect(leerToma(x)).toEqual(t);
  });

  it("rechaza lo que no se puede tocar o no se entiende", () => {
    const t = con([0, 2, 3, 5]);
    const n = t.notas[0];
    const mal = [
      null,
      "toma",
      { ...t, id: "" },
      { ...t, compases: 0 },
      { ...t, compases: MAX_COMPASES + 1 },
      { ...t, acomp: "orquesta" },
      { ...t, desde: -1 },
      { ...t, desde: t.cancion.c.length },
      { ...t, notas: [{ ...n, f: 23 }] },
      { ...t, notas: [{ ...n, s: 7 }] },
      { ...t, notas: [{ ...n, b: 1.5 }] },
      { ...t, notas: [{ ...n, d: 0 }] },
      { ...t, notas: [{ ...n, t: "x" }] },
      { ...t, notas: [{ ...n, sube: 2 }] },
      { ...t, notas: [{ ...n, b: 31, d: 2 }] },
      { ...t, cancion: { ...t.cancion, g: "polka" } },
      { ...t, cancion: { ...t.cancion, c: [] } },
      { ...t, cancion: { ...t.cancion, c: ["9:zz"] } },
    ];
    for (const x of mal) expect(leerToma(x)).toBeNull();
  });
});

describe("edición", () => {
  it("no toca la toma que recibe", () => {
    const t = con([0, 2, 3, 5]);
    const copia = JSON.parse(JSON.stringify(t));
    cambiarTraste(t, 0, 9);
    borrarNota(t, 0);
    insertarNota(t, { b: 4, d: 2, s: 1, f: 0 });
    expect(t).toEqual(copia);
  });

  it("una toma vacía copia la canción", () => {
    const c = tema(1);
    const t = tomaVacia({ ...vacia(), cancion: c });
    c.c.push("0:M");
    expect(t.cancion.c).not.toEqual(c.c);
    expect(t.notas).toEqual([]);
  });

  it("cambia de cuerda sin cambiar lo que suena", () => {
    const t = con([0, 2, 3, 7]); // Re
    const aguda = ok(moverDeCuerda(t, 0, -1)).toma.notas[0];
    expect([aguda.s, aguda.f]).toEqual([2, 3]);
    const grave = ok(moverDeCuerda(t, 0, 1)).toma.notas[0];
    expect([grave.s, grave.f]).toEqual([4, 12]);
    expect(alturaDe(grave.s, grave.f)).toBe(62);
  });

  it("no cambia de cuerda si no hay cuerda o el traste no existe", () => {
    expect(moverDeCuerda(con([0, 2, 1, 5]), 0, -1)).toBeNull();
    expect(moverDeCuerda(con([0, 2, 6, 5]), 0, 1)).toBeNull();
    // 3ª cuerda traste 2 (La): en la 2ª sería el traste -2
    expect(moverDeCuerda(con([0, 2, 3, 2]), 0, -1)).toBeNull();
  });

  it("dos notas no suenan a la vez en la misma cuerda; en cuerdas distintas sí", () => {
    const t = con([0, 4, 3, 5]);
    expect(insertarNota(t, { b: 2, d: 2, s: 3, f: 7 })).toBeNull();
    expect(insertarNota(t, { b: 2, d: 2, s: 2, f: 5 })).not.toBeNull();
    expect(insertarNota(t, { b: 4, d: 2, s: 3, f: 7 })).not.toBeNull();
    // la 3ª traste 7 pasaría a la 2ª traste 3, donde ya suena otra nota
    const acorde = con([0, 4, 3, 7], [0, 4, 2, 5]);
    expect(acorde.notas.map((n) => n.s)).toEqual([2, 3]);
    expect(moverDeCuerda(acorde, 1, -1)).toBeNull();
  });

  it("insertar después del final alarga la toma", () => {
    const r = ok(insertarNota(vacia(1), { b: 30, d: 4, s: 1, f: 3 }));
    expect(r.toma.compases).toBe(3);
    expect(r.toma.notas[0].de).toBe("yo");
    expect(
      insertarNota(vacia(1), { b: MAX_COMPASES * 16, d: 1, s: 1, f: 0 }),
    ).toBeNull();
    expect(insertarNota(vacia(), { b: 1.5, d: 1, s: 1, f: 0 })).toBeNull();
    expect(insertarNota(vacia(), { b: 0, d: 1, s: 1, f: 23 })).toBeNull();
  });

  it("la duración no puede pisar a la siguiente ni pasarse del final", () => {
    const t = con([0, 2, 3, 5], [4, 2, 3, 7]);
    expect(ok(cambiarDuracion(t, 0, 4)).toma.notas[0].d).toBe(4);
    expect(cambiarDuracion(t, 0, 5)).toBeNull();
    expect(cambiarDuracion(t, 1, 29)).toBeNull();
    expect(cambiarDuracion(t, 0, 0)).toBeNull();
  });

  it("mover en el tiempo reordena y dice dónde quedó la nota", () => {
    const t = con([0, 2, 3, 5], [4, 2, 2, 5]);
    const r = ok(moverEnElTiempo(t, 0, 6));
    expect(r.i).toBe(1);
    expect(r.toma.notas.map((n) => n.b)).toEqual([4, 6]);
    expect(moverEnElTiempo(t, 0, -1)).toBeNull();
  });

  it("los ligados salen de la nota anterior, en la misma cuerda y sin silencio", () => {
    const t = con([0, 2, 3, 5], [2, 2, 3, 7], [6, 2, 3, 5]);
    expect(llegadaPosible(t, 1, "h")).toBe(true);
    expect(llegadaPosible(t, 1, "p")).toBe(false);
    expect(llegadaPosible(t, 1, "s")).toBe(true);
    // entre la 2ª y la 3ª hay silencio
    expect(llegadaPosible(t, 2, "p")).toBe(false);
    expect(llegadaPosible(t, 0, "h")).toBe(false);
    expect(ponerLlegada(t, 1, "p")).toBeNull();
    // no se liga después de un bend
    const b = ok(ponerAdorno(t, 0, "b")).toma;
    expect(llegadaPosible(b, 1, "h")).toBe(false);
  });

  it("si la nota de la que sale un ligado cambia, el ligado se saca", () => {
    let t = con([0, 2, 3, 5], [2, 2, 3, 7]);
    t = ok(ponerLlegada(t, 1, "h")).toma;
    expect(ok(cambiarTraste(t, 0, 6)).toma.notas[1].t).toBe("h");
    expect(ok(cambiarTraste(t, 0, 9)).toma.notas[1].t).toBe("");
    expect(ok(moverDeCuerda(t, 0, 1)).toma.notas[1].t).toBe("");
    expect(ok(ponerAdorno(t, 0, "b")).toma.notas[1].t).toBe("");
    expect(ok(borrarNota(t, 0)).toma.notas[0].t).toBe("");
    // el ligado de la nota que se edita también
    expect(ok(cambiarTraste(t, 1, 4)).toma.notas[1].t).toBe("");
  });

  it("los ligados que ya venían imposibles quedan como estaban", () => {
    const t = con([0, 2, 3, 5], [8, 2, 3, 7], [12, 2, 1, 0]);
    // una nota grabada con un slide desde lejos (por ejemplo, de la página)
    t.notas[1] = { ...t.notas[1], t: "s" };
    expect(ok(cambiarTraste(t, 2, 3)).toma.notas[1].t).toBe("s");
  });

  it("bend, vibrato y marcas", () => {
    const t = con([0, 4, 3, 7]);
    const b = ok(ponerAdorno(t, 0, "b", 3)).toma;
    expect(b.notas[0]).toMatchObject({ x: "b", sube: 3 });
    const v = ok(ponerAdorno(b, 0, "v")).toma.notas[0];
    expect(v.x).toBe("v");
    expect(v.sube).toBeUndefined();
    expect(ponerAdorno(t, 0, "b", 4)).toBeNull();
    const m = ok(ponerMarca(t, 0, "mu", true)).toma;
    expect(m.notas[0].mu).toBe(true);
    expect("mu" in ok(ponerMarca(m, 0, "mu", false)).toma.notas[0]).toBe(false);
  });

  it("los índices fuera de la toma no se editan", () => {
    const t = con([0, 4, 3, 7]);
    expect(cambiarTraste(t, 1, 3)).toBeNull();
    expect(borrarNota(t, -1)).toBeNull();
    expect(moverEnElTiempo(t, 0.5, 1)).toBeNull();
  });

  it("los compases no se acortan si cortarían notas", () => {
    const t = con([20, 4, 1, 0]);
    expect(ponerCompases(t, 1)).toBeNull();
    expect(ponerCompases(t, 4)!.compases).toBe(4);
    expect(ponerCompases(t, 0)).toBeNull();
  });
});

describe("púas de la toma", () => {
  it("las notas ligadas en la misma cuerda van con la púa anterior", () => {
    const t = ok(ponerLlegada(con([0, 4, 3, 5], [4, 4, 3, 7]), 1, "h")).toma;
    const l = punteos(t);
    expect(l).toHaveLength(1);
    expect(l[0].b).toBe(0);
    expect(l[0].notas.map((e) => e.t)).toEqual(["", "h"]);
  });

  it("otra cuerda, una nota suelta o una pausa: púa nueva", () => {
    const t = con([0, 4, 3, 5], [4, 4, 2, 5], [12, 4, 3, 7]);
    // la de la 3ª cuerda en 12 no puede ligarse: la anterior terminó en 4
    const conT: Toma = {
      ...t,
      notas: t.notas.map((e, i) => (i == 2 ? { ...e, t: "s" } : e)),
    };
    const l = punteos(conT);
    expect(l.map((p) => p.b)).toEqual([0, 4, 12]);
    // la que no pudo ligarse suena con su púa, sin llegada
    expect(l[2].notas[0].t).toBe("");
  });

  it("después de un bend o de una muda no se liga", () => {
    const t = ok(ponerLlegada(con([0, 4, 3, 5], [4, 4, 3, 7]), 1, "h")).toma;
    const bend: Toma = {
      ...t,
      notas: t.notas.map((e, i) => (i == 0 ? { ...e, x: "b" } : e)),
    };
    expect(punteos(bend)).toHaveLength(2);
    const muda: Toma = {
      ...t,
      notas: t.notas.map((e, i) => (i == 0 ? { ...e, mu: true } : e)),
    };
    expect(punteos(muda)).toHaveLength(2);
  });

  it("se agrupan por la semicorchea en que empiezan", () => {
    const m = punteosPorSemicorchea(
      con([0, 4, 3, 5], [0, 4, 2, 5], [8, 2, 1, 3]),
    );
    expect([...m.keys()]).toEqual([0, 8]);
    expect(m.get(0)).toHaveLength(2);
    expect(m.get(8)![0].notas[0].m).toBe(67);
  });
});

describe("textos de la toma", () => {
  it("cuenta los compases desde la primera nota", () => {
    const n = (b: number) => ({ b }) as NotaToma;
    expect(enNumeros({ notas: [n(50), n(54), n(60)] })).toBe(
      "3 notas en 1 compás",
    );
    expect(enNumeros({ notas: [n(50), n(70)] })).toBe("2 notas en 2 compases");
    expect(enNumeros({ notas: [n(0)] })).toBe("1 nota en 1 compás");
    expect(enNumeros({ notas: [] })).toBe("0 notas");
  });

  it("dónde cae cada semicorchea", () => {
    expect(lugarEnLaToma(0)).toBe("compás 1, tiempo 1");
    expect(lugarEnLaToma(22)).toBe("compás 2, tiempo 2 y ½");
    expect(lugarEnLaToma(15)).toBe("compás 1, tiempo 4 y ¾");
  });

  it("las duraciones con nombre y sus pasos", () => {
    expect(nombreDeDuracion(6)).toBe("negra con puntillo");
    expect(nombreDeDuracion(5)).toBe("5 semicorcheas");
    expect(duracionVecina(4, 1)).toBe(6);
    expect(duracionVecina(5, -1)).toBe(4);
    expect(duracionVecina(1, -1)).toBeNull();
    expect(duracionVecina(16, 1)).toBeNull();
  });

  it("describe una nota con sus técnicas", () => {
    let t = con([0, 4, 3, 5], [4, 4, 3, 7]);
    t = ok(ponerLlegada(t, 1, "h")).toma;
    t = ok(ponerAdorno(t, 1, "b", 3)).toma;
    t = ok(ponerMarca(t, 1, "pm", true)).toma;
    expect(describirNota(t, t.notas[1], "do")).toBe(
      "Re, 3ª cuerda, traste 7, negra, con hammer-on, bend de un tono y medio y palm mute. Compás 1, tiempo 2.",
    );
    const m = ok(ponerMarca(t, 0, "mu", true)).toma;
    expect(describirNota(m, m.notas[0], "do")).toBe(
      "Muda, 3ª cuerda, negra. Compás 1, tiempo 1.",
    );
  });
});
