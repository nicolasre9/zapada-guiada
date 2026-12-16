// Genera src/core/__fixtures__/generacion.json: frases, solos y riffs que produce
// la app ANTES de mover la generación al núcleo (src/legacy/app.js del commit
// 57429e2), con semillas fijas. Los tests del núcleo tienen que reproducirlos
// nota por nota.
//
// Uso: npx tsx scripts/fixtures-generacion.ts
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

import * as core from "../src/core";
import {
  ESCENARIOS,
  serializar,
  type Escenario,
} from "./escenarios-generacion";

const ORIGEN = "57429e2";
const L = execSync(`git show ${ORIGEN}:src/legacy/app.js`, {
  encoding: "utf8",
}).split(/\r?\n/);
const tramo = (desde: string, hasta: string) => {
  const a = L.findIndex((l) => l.startsWith(desde));
  const b = L.findIndex((l) => l.startsWith(hasta));
  if (a < 0 || b < 0) throw new Error(`no encontré ${desde} / ${hasta}`);
  return L.slice(a, b).join("\n");
};
const codigo = [
  tramo("const $=", "const RG0="), // núcleo, textos y RH
  tramo("let sel=0", "/* ---------- sonido"), // mapa, dificultad, frases y solo
  tramo("/* ---------- fábrica de riffs", "function tocaR"), // riffs
].join("\n");

// Azar compartido: el código original toma rnd y pick una sola vez al cargar.
let actual = core.crearAzar(1);
const azar = {
  siguiente: () => actual.siguiente(),
  elegir: <T>(l: readonly T[]) => actual.elegir(l),
};

// Las mismas importaciones (con sus alias) que declara app.js.
const importados = L.join("\n")
  .match(/import \{([\s\S]*?)\} from "@\/core"/)![1]
  .replace(/ as /g, ": ");
const crear = new Function(
  "__core",
  "__S",
  "document",
  `const {${importados}} = __core;
  let S=__S;
  ${codigo}
  return {mk,newBase,newAns,ending,encaja,compose,conBO,plano,armar,nuevoR,NC,
    get MAPN(){return MAPN},get LAD(){return LAD},get BC(){return BC},get CF(){return CF},
    get zz(){return zz},get SO(){return SO},get tr(){return TRE.indexOf(tr_)}};`,
);

function correr(e: Escenario) {
  const S = structuredClone(e.estado);
  const api = crear({ ...core, crearAzar: () => azar }, S, {
    getElementById: () => null,
  });
  const r: Record<string, unknown> = {};
  api.mk();
  r.mapa = {
    MAPN: api.MAPN.map((n: { i: number }) => n.i),
    LAD: api.LAD,
    BC: api.BC,
    CF: api.CF,
  };
  const intentar = (f: () => unknown) => {
    try {
      return f();
    } catch (err) {
      return { error: String(err) };
    }
  };

  actual = core.crearAzar(e.semilla);
  let base: unknown[] = [];
  r.frases = Array.from({ length: 6 }, (_, R) =>
    intentar(() =>
      api.conBO(core.md(R * 4, api.NC()), () => {
        if (R % 3 == 0) base = api.newBase();
        const call = api.encaja(base, 0);
        const ans = [
          () => api.encaja(call, 2),
          () => api.ending(call),
          () => api.newAns(),
        ][R % 3]();
        return { zz: api.zz, call: serializar(call), ans: serializar(ans) };
      }),
    ),
  );

  actual = core.crearAzar(e.semilla + 1);
  r.solo = intentar(() => {
    api.compose();
    return {
      tr: api.tr,
      SO: api.SO.map(
        (x: {
          sec: number;
          j: number;
          bo: number;
          P: { i: number }[];
          call: unknown[];
          ans: unknown[];
        }) => ({
          sec: x.sec,
          j: x.j,
          bo: x.bo,
          P: x.P.map((n) => n.i),
          call: serializar(x.call),
          ans: serializar(x.ans),
        }),
      ),
    };
  });

  actual = core.crearAzar(e.semilla + 2);
  r.riffs = Array.from({ length: 4 }, (_, i) =>
    intentar(() => {
      const rf = api.nuevoR();
      if (i == 1) rf.e = ["sube", "baja", "calla", "quinta"][e.semilla % 4];
      if (i == 2) {
        rf.q = ["limpio", "mute", "quintas", "ligado"][e.semilla % 4];
        rf.ed = { 1: { d: 2 }, 3: { mu: 1 }, 5: { d: -3 } };
      }
      if (i == 3) rf.sg = 0;
      return {
        rf,
        plano: api.plano(rf),
        a0: serializar(api.armar(rf, 0)),
        a2: serializar(api.armar(rf, 2)),
      };
    }),
  );
  return r;
}

const salida = {
  origen: ORIGEN,
  escenarios: ESCENARIOS.map((e) => ({ ...e, r: correr(e) })),
};
mkdirSync("src/core/__fixtures__", { recursive: true });
writeFileSync("src/core/__fixtures__/generacion.json", JSON.stringify(salida));
const errores = salida.escenarios.flatMap(
  (e) => JSON.stringify(e.r).match(/"error":"[^"]*"/g) ?? [],
);
console.log(
  `${salida.escenarios.length} escenarios, ${errores.length} errores`,
  [...new Set(errores)].slice(0, 5),
);
