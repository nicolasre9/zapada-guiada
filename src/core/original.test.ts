/*
 * Equivalencia con el código original: cada función del núcleo tiene que dar
 * exactamente lo mismo que el index.html del commit 3097054 sobre miles de
 * entradas. Los fixtures se regeneran con: node scripts/fixtures-originales.mjs
 */
import { describe, expect, it } from "vitest";

import fx from "./__fixtures__/original.json";
import {
  ABIERTAS,
  CALIDADES,
  CANCIONES,
  CEJILLA_A,
  CEJILLA_E,
  GENEROS,
  GOLPES,
  MODOS,
  PATRONES,
  formaORespaldo,
  acorde,
  adapta,
  forma,
  kind,
  lee,
  leeUno,
  nombreAcorde,
  notacionDe,
  pega,
  propios,
  siente,
  tema,
  tonoDe,
  versiones,
  type Tono,
} from "./index";

// el original nombraba las notas en Do Re Mi y los acordes en letras: hoy
// cada cosa sale del sistema que corresponde
const NOTACION_LA_MENOR = notacionDe({ r: 9, mo: "menor" }, "c");

describe("núcleo vs. código original", () => {
  it("datos: modos, calidades, digitaciones, géneros, patrones y canciones", () => {
    const D = fx.datos;
    expect(MODOS).toEqual(D.MO);
    expect(CALIDADES).toEqual(D.QU);
    expect(ABIERTAS).toEqual(D.AB);
    expect(CEJILLA_E).toEqual(D.FE);
    expect(CEJILLA_A).toEqual(D.FA);
    // después del original se agregaron géneros, patrones y canciones: los
    // originales tienen que seguir iguales
    expect(GENEROS).toMatchObject(D.GE);
    expect(PATRONES).toMatchObject(D.PT);
    expect(GOLPES).toEqual(D.BR);
    expect(CANCIONES.slice(0, D.TE.length)).toEqual(D.TE);
  });

  it("notación (bemoles o sostenidos) en los 84 tonos", () => {
    for (const { k, NOM, CI } of fx.nombres) {
      const notas = notacionDe(k as Tono, "do").notas;
      const cifrado = notacionDe(k as Tono, "c").cifrado;
      expect([notas, cifrado], JSON.stringify(k)).toEqual([NOM, CI]);
    }
  });

  it("los 228 acordes", () => {
    for (const { n, ...esperado } of fx.acordes) {
      const c = acorde(esperado.id);
      expect(c).toEqual(esperado);
      expect(nombreAcorde(c, NOTACION_LA_MENOR.cifrado)).toBe(n);
    }
  });

  it("reposo, color y tensión de cada nota sobre cada acorde", () => {
    for (const { id, k } of fx.kind)
      expect(
        k.map((_, m) => kind(m + 48, acorde(id))),
        id,
      ).toEqual(k);
  });

  it("parser de acordes sueltos", () => {
    for (const { w, id } of fx.cifrados) expect(leeUno(w), w).toBe(id);
  });

  it("parser de progresiones y detección de tono", () => {
    for (const { t, tono, ...lectura } of fx.progresiones) {
      const r = lee(t);
      expect(r, t).toEqual(lectura);
      expect(r.c.length ? tonoDe(r.c) : null, t).toEqual(tono);
    }
  });

  it("acordes propios, qué hacen sentir y cuánto pegan", () => {
    for (const { k, ids } of fx.propios)
      expect(propios(k as Tono)).toEqual(ids);
    for (const { k, s } of fx.siente)
      for (const [id, txt] of s) expect(siente(id, k as Tono), id).toBe(txt);
    for (const { k, p } of fx.pega)
      for (const [a, b, v] of p)
        expect(pega(a as string, b as string, k as Tono)).toBe(v);
  });

  it("notas del mapa cuando un acorde trae notas de afuera del tono", () => {
    for (const { k, casos } of fx.adapta)
      for (const { set, id, r } of casos)
        expect(
          adapta(
            set,
            acorde(id),
            k as Tono,
            MODOS[(k as Tono).mo].f.map((x) => (x + k.r) % 12),
          ),
          id,
        ).toEqual(r);
  });

  it("digitaciones", () => {
    for (const { id, f } of fx.formas) expect(forma(id), id).toEqual(f);
  });

  it("versiones de cada acorde en cada tono", () => {
    let corregidos = 0;
    for (const { k, full, v } of fx.versiones) {
      const { cifrado } = notacionDe(k as Tono, "c");
      for (const [id, esperado] of v as [string, unknown][]) {
        const r = versiones(id, full, cifrado);
        if (esperado !== null) {
          expect(r, id).toEqual(esperado);
          continue;
        }
        // Diferencia intencional: el original fallaba; ahora usa la forma del acorde base.
        corregidos++;
        expect(r[0][0], id).toBe(nombreAcorde(acorde(id), cifrado));
        expect([r[0][1], r[0][2]], id).toEqual(formaORespaldo(id));
      }
    }
    expect(corregidos).toBeGreaterThan(0);
  });

  it("canciones incluidas", () => {
    fx.temas.forEach((t, i) => expect(tema(i)).toEqual(t));
  });
});
