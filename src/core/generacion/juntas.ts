/*
 * Dobles y triples cuerdas: a algunas notas de la melodía se les suma una o
 * dos notas en otras cuerdas, que suenan junto con ella.
 *
 * Va aparte del generador y con su propio azar, para que las frases sigan
 * siendo las mismas que las de la app original. Son dos pasos: `marcar` elige
 * una vez en qué nota de la frase va (la marca viaja con la nota) y `resolver`
 * busca con qué notas, sobre el acorde que suena en cada vuelta.
 */
import type { Azar } from "../azar";
import { iv, kind } from "../teoria/acordes";
import type { Acorde } from "../teoria/tipos";
import type { Generador } from "./generador";
import type { Evento, NotaMastil } from "./tipos";

/** Desde qué cantidad de notas por frase hay dobles (nivel 5) y triples (nivel 7). */
const DESDE_DOBLES = 3;
const DESDE_TRIPLES = 4;

/** En cuántas frases aparece: una de cada tres; en el clímax del solo, más. */
const EN_LA_FRASE = 0.33;
const EN_EL_CLIMAX = 0.6;
/** Con todas las técnicas, los ligados dejan pocas notas libres: se compensa. */
const CON_MUCHOS_LIGADOS = 0.55;
/** Al improvisar: en las notas largas que cierran una idea y en las medianas. */
const AL_CERRAR = 0.25;
const DE_PASO = 0.06;

/** Cuánto dura como mínimo la nota que lleva acompañantes, en semicorcheas. */
const LARGA = 4;
/** Lo más grave que baja un acompañante (Do de la 5ª cuerda): más abajo embarra. */
const PISO = 48;
/** Lo más que se abre la mano, en trastes. */
const APERTURA = 3;

/** Cuánto cuesta cada distancia a la melodía: mejor terceras, después cuartas y sextas. */
const COSTO: Readonly<Record<number, number>> = {
  3: 0,
  4: 0,
  5: 1,
  7: 2,
  8: 1,
  9: 1,
};

/** Si la mano llega a tocarlas a la vez (las cuerdas al aire no cuentan). */
const entraEnLaMano = (l: readonly NotaMastil[]) => {
  const f = l.map((n) => n.f).filter(Boolean);
  return !f.length || Math.max(...f) - Math.min(...f) <= APERTURA;
};

export class NotasJuntas {
  constructor(
    private g: Generador,
    private azar: Azar,
  ) {}

  private get activas() {
    const S = this.g.estado;
    return !!S.tec.d && S.df.n >= DESDE_DOBLES;
  }

  private cuantas(pideTres: boolean): 1 | 2 {
    return pideTres &&
      this.g.estado.df.n >= DESDE_TRIPLES &&
      this.azar.siguiente() < 0.4
      ? 2
      : 1;
  }

  /** Elige, a veces, una nota larga o la final para que lleve acompañantes. */
  marcar(l: Evento[], climax = false): Evento[] {
    if (!this.activas) return l;
    const p = climax
      ? EN_EL_CLIMAX
      : this.g.estado.df.t > 2
        ? CON_MUCHOS_LIGADOS
        : EN_LA_FRASE;
    if (this.azar.siguiente() >= p) return l;
    const fin = l.length - 1;
    const puede = l
      .map((_, k) => k)
      .filter((k) => (l[k].d >= LARGA || k == fin) && this.libre(l, k));
    if (!puede.length) return l;
    // la final, el doble de probable
    const k = this.azar.elegir(puede.includes(fin) ? [...puede, fin] : puede);
    const jn = this.cuantas(k == fin || climax);
    return l.map((e, i) => (i == k ? { ...e, jn } : e));
  }

  /** Si la nota suena con su propia púa, sin bend ni un ligado que la siga. */
  private libre(l: readonly Evento[], k: number) {
    return !l[k].t && l[k].x != "b" && !l[k + 1]?.t;
  }

  /**
   * Pone los acompañantes de las notas marcadas, sobre los acordes de la
   * ventana (off: 0 la pregunta, 2 la respuesta). Siempre da lo mismo para la
   * misma frase. Si no hay con qué, la nota queda sola.
   */
  resolver(l: Evento[], off: number): Evento[] {
    if (!l.some((e) => e.jn)) return l;
    return l.map((e, k) => {
      if (!e.jn) return e;
      const limpia = { ...e };
      delete limpia.j;
      if (!this.activas || !this.libre(l, k)) return limpia;
      const b = off + (e.b >> 4);
      const hasta = off + ((Math.ceil(e.b + e.d - 0.01) - 1) >> 4);
      const j = this.buscar(
        e.n,
        e.jn,
        this.g.acordeEn(b),
        hasta > b ? this.g.acordeEn(hasta) : null,
        e.P,
      );
      return j.length ? { ...limpia, j } : limpia;
    });
  }

  /** Los acompañantes de una nota improvisada (casi siempre, ninguno). */
  alImprovisar(n: NotaMastil, d: number, c: Acorde): NotaMastil[] {
    if (!this.activas || d < LARGA) return [];
    const cierra = d >= 8;
    if (this.azar.siguiente() >= (cierra ? AL_CERRAR : DE_PASO)) return [];
    return this.buscar(n, this.cuantas(cierra), c, null, null);
  }

  /**
   * Una o dos notas más graves que la melodía, que así queda arriba. `sigue`
   * es el acorde que viene si la nota se sostiene hasta ahí.
   */
  private buscar(
    n: NotaMastil,
    cuantas: 1 | 2,
    c: Acorde,
    sigue: Acorde | null,
    P: readonly NotaMastil[] | null,
  ): NotaMastil[] {
    const g = this.g;
    if (kind(n.m, c) == "t") return [];
    // con zonas elegidas, no se sale de los trastes de la frase
    const f = P && g.estado.zona != "todo" ? [n, ...P].map((x) => x.f) : null;
    const posibles = g
      .notasSobre(c)
      .filter(
        (x) =>
          x.s > n.s &&
          x.m >= PISO &&
          n.m - x.m in COSTO &&
          kind(x.m, c) != "t" &&
          !(sigue && kind(x.m, sigue) == "t") &&
          (!f || (x.f >= Math.min(...f) && x.f <= Math.max(...f))) &&
          entraEnLaMano([n, x]),
      );
    if (cuantas == 2) {
      const t = this.triada(n, c, sigue, f);
      if (t.length) return t;
    }
    const costo = (x: NotaMastil) =>
      COSTO[n.m - x.m] +
      (kind(x.m, c) == "r" ? 0 : 1) +
      Math.abs(x.f - n.f) * 0.1;
    // en cuerdas vecinas; las sextas pueden saltear una
    const l = posibles
      .filter((x) => x.s - n.s == 1 || (x.s - n.s == 2 && n.m - x.m > 7))
      .sort((a, b) => costo(a) - costo(b));
    return l.slice(0, 1);
  }

  /** Las otras dos notas del acorde en las dos cuerdas que siguen, o ninguna. */
  private triada(
    n: NotaMastil,
    c: Acorde,
    sigue: Acorde | null,
    f: readonly number[] | null,
  ): NotaMastil[] {
    if (kind(n.m, c) != "r") return [];
    const en = (s: number) =>
      this.g
        .notasSobre(c)
        .filter(
          (x) =>
            x.s == s &&
            x.m >= PISO &&
            kind(x.m, c) == "r" &&
            !(sigue && kind(x.m, sigue) == "t") &&
            (!f || (x.f >= Math.min(...f) && x.f <= Math.max(...f))),
        );
    for (const a of en(n.s + 1))
      for (const b of en(n.s + 2)) {
        const distintas = new Set([n, a, b].map((x) => iv(x.m, c))).size == 3;
        if (distintas && b.m < a.m && a.m < n.m && entraEnLaMano([n, a, b]))
          return [a, b];
      }
    return [];
  }
}
