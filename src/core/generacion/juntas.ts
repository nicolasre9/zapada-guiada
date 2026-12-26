/*
 * Dobles y triples cuerdas: a algunas notas de la melodía se les suma una o
 * dos notas en otras cuerdas, que suenan junto con ella.
 *
 * Va aparte del generador y con su propio azar, para que las frases sigan
 * siendo las mismas que las de la app original. Son dos pasos: `marcar` elige
 * una vez en qué nota de la frase va (la marca viaja con la nota) y `resolver`
 * busca con qué notas, sobre el acorde que suena en cada vuelta.
 *
 * Con un bend, la otra cuerda queda quieta (a veces en la misma nota a la que
 * llega el bend: el unísono) o, en los niveles más altos, se estira también.
 */
import type { Azar } from "../azar";
import { iv, kind } from "../teoria/acordes";
import type { Acorde } from "../teoria/tipos";
import type { Generador } from "./generador";
import type { Evento, NotaJunta, NotaMastil } from "./tipos";

/** Desde qué cantidad de notas por frase hay dobles (nivel 5) y triples (nivel 7). */
const DESDE_DOBLES = 3;
const DESDE_TRIPLES = 4;
/** Los bends con otra cuerda quieta (nivel 7) y los de dos cuerdas (nivel 9). */
const DESDE_BENDS = 4;
const DESDE_BENDS_DOBLES = 5;
/** De los bends con otra cuerda, en cuántos se estiran las dos. */
const SE_ESTIRAN_LAS_DOS = 0.4;
/** Y en cuántos queda quieta una tercera o una cuarta arriba, y no al unísono. */
const QUIETA_MAS_ARRIBA = 0.35;
/** Cuánto más se elige un bend que otra nota larga: hay pocos y quedan bien. */
const PESO_DEL_BEND = 3;

/** En cuántas frases aparece: una de cada tres; en el clímax del solo, más. */
const EN_LA_FRASE = 0.33;
const EN_EL_CLIMAX = 0.6;
/** Con todas las técnicas, los ligados dejan pocas notas libres: se compensa. */
const CON_MUCHOS_LIGADOS = 0.42;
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

/**
 * En un bend, a cuánto de la nota de llegada queda la cuerda quieta y cuánto
 * cuesta: mejor el unísono, después terceras y cuartas arriba.
 */
const COSTO_CON_BEND: Readonly<Record<number, number>> = {
  0: 0,
  3: 0.5,
  4: 0.5,
  5: 1,
};

/** Si la mano llega a tocarlas a la vez (las cuerdas al aire no cuentan). */
const entraEnLaMano = (l: readonly NotaMastil[]) => {
  const f = l.map((n) => n.f).filter(Boolean);
  return !f.length || Math.max(...f) - Math.min(...f) <= APERTURA;
};

/**
 * Una nota con sus acompañantes, separada en una nota por cuerda: cada una con
 * su altura y, si se estira, su bend.
 */
export function unaPorCuerda<
  N extends { m: number },
  E extends {
    n: N;
    m: number;
    x: string;
    j?: readonly (N & { b?: number })[];
  },
>(e: E): Omit<E, "j">[] {
  const { j, ...sola } = e;
  return [
    sola,
    ...(j ?? []).map((n) => ({
      ...sola,
      n,
      m: n.b ?? n.m,
      x: e.x == "b" && n.b == null ? "" : e.x,
    })),
  ];
}

export class NotasJuntas {
  constructor(
    private g: Generador,
    private azar: Azar,
  ) {}

  private get activas() {
    const S = this.g.estado;
    return !!S.tec.d && S.df.n >= DESDE_DOBLES;
  }

  /** Si los bends también pueden llevar otra cuerda. */
  private get conBends() {
    const S = this.g.estado;
    return this.activas && !!S.tec.b && S.df.n >= DESDE_BENDS;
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
    // la final, el doble de probable; un bend, más todavía
    const k = this.azar.elegir(
      puede.flatMap((k) =>
        Array<number>(l[k].x == "b" ? PESO_DEL_BEND : k == fin ? 2 : 1).fill(k),
      ),
    );
    if (l[k].x == "b") {
      const dos =
        this.g.estado.df.n >= DESDE_BENDS_DOBLES &&
        this.azar.siguiente() < SE_ESTIRAN_LAS_DOS;
      const jd = dos ? 1 : this.azar.siguiente() < QUIETA_MAS_ARRIBA ? 2 : null;
      return l.map((e, i) =>
        i == k ? { ...e, jn: 1, ...(jd ? { jd } : {}) } : e,
      );
    }
    const jn = this.cuantas(k == fin || climax);
    return l.map((e, i) => (i == k ? { ...e, jn } : e));
  }

  /** Si suena con su propia púa y no la sigue un ligado (y, si es un bend, se puede). */
  private libre(l: readonly Evento[], k: number) {
    return !l[k].t && !l[k + 1]?.t && (l[k].x != "b" || this.conBends);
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
      const c = this.g.acordeEn(b);
      const sigue = hasta > b ? this.g.acordeEn(hasta) : null;
      const j =
        e.x == "b"
          ? this.conBend(e, c, sigue)
          : this.buscar(e.n, e.jn, c, sigue, e.P);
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

  /** La otra cuerda de un bend: estirada también, si se pidió y se puede, o quieta. */
  private conBend(e: Evento, c: Acorde, sigue: Acorde | null): NotaJunta[] {
    const g = this.g;
    if (kind(e.m, c) == "t") return [];
    const f = g.estado.zona != "todo" ? [e.n, ...e.P].map((x) => x.f) : null;
    const bien = (m: number) =>
      kind(m, c) != "t" && !(sigue && kind(m, sigue) == "t");
    const posibles = g
      .notasSobre(c)
      .filter(
        (x) => x.f && (!f || (x.f >= Math.min(...f) && x.f <= Math.max(...f))),
      );
    if (e.jd == 1) {
      // la cuerda de abajo, sin entorchar, casi en el mismo traste
      const sube = e.m - e.n.m;
      const x = posibles
        .filter(
          (x) =>
            x.s == e.n.s + 1 &&
            x.s < 4 &&
            Math.abs(x.f - e.n.f) < 2 &&
            e.n.m - x.m in COSTO &&
            g.escalaSobre(c).has((x.m + sube) % 12) &&
            bien(x.m + sube),
        )
        .sort((a, b) => Math.abs(a.f - e.n.f) - Math.abs(b.f - e.n.f))[0];
      if (x) return [{ ...x, b: x.m + sube }];
    }
    const costo = (x: NotaMastil) =>
      x.m == e.m && e.jd == 2 ? 9 : COSTO_CON_BEND[x.m - e.m];
    // la cuerda de arriba, quieta: el índice atrás del bend o el meñique un
    // traste adelante
    return posibles
      .filter(
        (x) =>
          x.s == e.n.s - 1 &&
          x.m - e.m in COSTO_CON_BEND &&
          x.f <= e.n.f + 1 &&
          bien(x.m) &&
          entraEnLaMano([e.n, x]),
      )
      .sort((a, b) => costo(a) - costo(b))
      .slice(0, 1);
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
