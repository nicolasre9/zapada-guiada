// Genera src/core/__fixtures__/original.json: resultados del código ORIGINAL
// (index.html del commit 3097054) sobre muchas entradas. Los tests del núcleo
// comparan contra esto, así la migración a TypeScript no cambia ningún resultado.
//
// Uso: node scripts/fixtures-originales.mjs
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const ORIGEN = "3097054";
const lineas = execSync(`git show ${ORIGEN}:index.html`, { encoding: "utf8" })
  .split(/\r?\n/)
  // De "const $=..." hasta "const tema=..." inclusive: teoría, guitarra, géneros y canciones.
  .slice(175, 259)
  .join("\n");

const o = new Function(
  "document",
  `${lineas}
  return {PT,BR,NS,NB,CS,CB,NOM,CI,md,MO,QU,acorde,iv,kind,adapta,suf,leeUno,lee,tonoDe,ponNombres,propios,siente,pega,AB,FE,FA,mueve,forma,versiones,TE,tema,GE};`,
)({ getElementById: () => null });

const RAICES = [...Array(12).keys()];
const CALIDADES = Object.keys(o.QU);
const MODOS = Object.keys(o.MO);
const IDS = RAICES.flatMap((r) => CALIDADES.map((q) => `${r}:${q}`));
const plano = (c) => ({
  id: c.id,
  r: c.r,
  q: c.q,
  t: c.t,
  fi: c.fi,
  te: c.te,
  p: c.p,
  b: c.b,
});
const tono = (r, mo) => ({ r, mo });
const TONOS = RAICES.flatMap((r) => MODOS.map((mo) => tono(r, mo)));

// Cifrados para el parser: americano, español, alteraciones, barras, basura.
const CIFRADOS = [
  ...[
    "C",
    "C#",
    "Db",
    "D",
    "D#",
    "Eb",
    "E",
    "F",
    "F#",
    "Gb",
    "G",
    "G#",
    "Ab",
    "A",
    "A#",
    "Bb",
    "B",
  ].flatMap((r) =>
    [
      "",
      "m",
      "7",
      "m7",
      "maj7",
      "M7",
      "Δ7",
      "sus2",
      "sus4",
      "sus",
      "add9",
      "madd9",
      "9",
      "m9",
      "maj9",
      "6",
      "m6",
      "5",
      "dim",
      "dim7",
      "°",
      "m7b5",
      "ø",
      "aug",
      "+",
      "7b9",
      "13",
      "11",
      "7sus4",
      "maj7#11",
      "min",
      "-7",
      "6/9",
      "M",
    ].map((s) => r + s),
  ),
  ...[
    "Do",
    "Re",
    "Mi",
    "Fa",
    "Sol",
    "La",
    "Si",
    "do",
    "sol#",
    "Sib",
    "Mib",
    "LA",
  ].flatMap((r) =>
    ["", "m", "7", "m7", "maj7", "dim", "sus4"].map((s) => r + s),
  ),
  "C/E",
  "Am/G",
  "D/F#",
  "Sol/Si",
  "La/do#",
  "C♯m",
  "B♭7",
  "Cm7(b5)",
  "Am(add9)",
  "C(add9)",
  "Bbmaj7(#11)",
  "",
  "H",
  "X",
  "Cx",
  "Cmaj13",
  "Am11",
  "E7#9",
  "Csus",
  "Dodim",
  "Do",
  "C2",
  "Am2",
  "C7M",
  "Cmi7",
  "Cmin7b5",
];

const PROGRESIONES = [
  ...o.TE.map((t) => t[4]),
  "Am | F  C x2 | %",
  "C G Am F x4",
  "Am - F - C - G",
  "Em C G D",
  "Dm7 G7 Cmaj7",
  "E A B7 E",
  "Am Dm E7 Am",
  "G D Em C | G D C C",
  "Bm G D A",
  "F#m D A E",
  "Cm Ab Eb Bb",
  "D A Bm G",
  "E7 A7 E7 B7",
  "Am7 D7 Gmaj7 Cmaj7 F#m7b5 B7 Em",
  "C (x3) G",
  "[Am] [F]",
  "La menor Re",
  "Am Dm G C F Bdim E Am x20",
  "zz yy",
  "Am, F, C; G",
  "C > G > Am",
];

const salida = { origen: ORIGEN };

// Nombres de notas según el tono (bemoles o sostenidos).
salida.nombres = TONOS.map((k) => {
  o.ponNombres(k);
  return { k, NOM: [...o.NOM], CI: [...o.CI] };
});
o.ponNombres(tono(9, "menor"));

salida.acordes = IDS.map((id) => ({
  ...plano(o.acorde(id)),
  n: o.acorde(id).n,
}));

salida.kind = IDS.map((id) => ({
  id,
  k: RAICES.map((m) => o.kind(m + 48, o.acorde(id))),
}));

salida.cifrados = CIFRADOS.map((w) => ({ w, id: o.leeUno(w) }));

salida.progresiones = PROGRESIONES.map((t) => {
  const r = o.lee(t);
  return { t, ...r, tono: r.c.length ? o.tonoDe(r.c) : null };
});

salida.propios = TONOS.map((k) => ({ k, ids: o.propios(k) }));

salida.siente = TONOS.map((k) => {
  const ids = [
    ...new Set([...o.propios(k), ...IDS.filter((_, i) => i % 7 === k.r % 7)]),
  ];
  return { k, s: ids.map((id) => [id, o.siente(id, k)]) };
});

salida.pega = TONOS.filter((_, i) => i % 3 === 0).map((k) => {
  const ids = o.propios(k);
  return { k, p: ids.flatMap((a) => ids.map((b) => [a, b, o.pega(a, b, k)])) };
});

salida.adapta = o.TE.map((t) => {
  const k = tono(t[2], t[3]);
  const M = o.MO[k.mo];
  const f = (l) => l.map((x) => o.md(x + k.r));
  const ids = o.lee(t[4]).c;
  return {
    k,
    casos: [M.t, M.p, M.f].flatMap((set) =>
      ids.map((id) => ({
        set: f(set),
        id,
        r: o.adapta(f(set), o.acorde(id), k, f(M.f)),
      })),
    ),
  };
});

salida.formas = IDS.map((id) => ({ id, f: o.forma(id) }));

// versiones depende de los nombres (CI) y de la escala completa del tono.
salida.versiones = TONOS.map((k) => {
  o.ponNombres(k);
  const full = o.MO[k.mo].f.map((x) => o.md(x + k.r));
  const ids = [
    ...new Set([...o.propios(k), ...IDS.filter((_, i) => i % 5 === k.r % 5)]),
  ];
  // Sin forma conocida, el original falla: queda registrado como null.
  const v = (id) => {
    try {
      return o.versiones(id, full);
    } catch {
      return null;
    }
  };
  return { k, full, v: ids.map((id) => [id, v(id)]) };
});

salida.temas = o.TE.map((_, i) => o.tema(i));
salida.datos = {
  MO: o.MO,
  QU: o.QU,
  GE: o.GE,
  PT: o.PT,
  BR: o.BR,
  TE: o.TE,
  AB: o.AB,
  FE: o.FE,
  FA: o.FA,
};

mkdirSync("src/core/__fixtures__", { recursive: true });
writeFileSync("src/core/__fixtures__/original.json", JSON.stringify(salida));
console.log(
  Object.fromEntries(
    Object.entries(salida).map(([k, v]) => [
      k,
      Array.isArray(v) ? v.length : v,
    ]),
  ),
);
