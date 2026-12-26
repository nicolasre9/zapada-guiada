/*
 * "Que improvise la página": cada tanto, una nota (o dos, ligadas) cerca de
 * la anterior, que prefiere los reposos y los colores del acorde que suena;
 * cada algunas notas, un silencio, y al final de cada idea una nota larga
 * que cierra en reposo. Portado de la app original.
 */
import {
  kind,
  type Acorde,
  type Adorno,
  type Azar,
  type Llegada,
  type NotaMastil,
} from "@/core";

/** Una nota de la improvisación; b y d en semicorcheas. */
export interface NotaImprovisada {
  b: number;
  d: number;
  n: NotaMastil;
  m: number;
  t: Llegada;
  x: Adorno;
  /** Las que suenan con ella, en otras cuerdas (las suma la tocada). */
  j?: NotaMastil[];
}

/** Qué técnicas se permiten (ver los ajustes). */
export interface TecnicasPermitidas {
  h: number;
  p: number;
  s: number;
  v: number;
}

export class Improvisador {
  /** Semicorchea desde la que puede tocar otra vez. */
  private desde = 0;
  /** Semicorcheas de silencio que faltan. */
  private silencio = 0;
  /** Notas que faltan para cerrar la idea. */
  private quedan = 4;
  /** La última nota tocada. */
  private ultima: NotaMastil | null = null;

  constructor(private azar: Azar) {}

  /** Al empezar a tocar: idea nueva, sin silencio. */
  reiniciar() {
    this.despertar();
    this.quedan = 4;
  }

  /** Que vuelva a tocar ya, sin esperar el silencio. */
  despertar() {
    this.desde = 0;
    this.silencio = 0;
  }

  /** Las notas del mapa cerca de n (cuerda vecina, a menos de cuatro trastes). */
  private cerca(n: NotaMastil, mapa: readonly NotaMastil[]) {
    return mapa.filter(
      (z) => z != n && Math.abs(z.s - n.s) < 2 && Math.abs(z.f - n.f) < 4,
    );
  }

  /**
   * La semicorchea st (de la vuelta), sobre el acorde c con las notas del
   * mapa `mapa`. Devuelve lo que toca ahora, o null si no toca.
   */
  paso(
    st: number,
    c: Acorde,
    mapa: readonly NotaMastil[],
    tec: TecnicasPermitidas,
  ): NotaImprovisada[] | null {
    const rnd = () => this.azar.siguiente();
    const pick = <T>(l: readonly T[]) => this.azar.elegir(l);
    if (st % 2 || st < this.desde) return null;
    if (this.silencio > 0) {
      this.silencio -= 2;
      return null;
    }
    if (rnd() < 0.18) return null;
    const cierra = this.quedan < 2;
    const jn = this.ultima;
    // al cerrar, casi siempre un reposo; si no, colores y reposos; graves y repetidas, poco
    const elegir = (l: readonly NotaMastil[]) => {
      const w = l.map((z) => {
        const k = kind(z.m, c);
        return (
          (cierra
            ? k == "r"
              ? 9
              : k == "c"
                ? 2
                : 0.05
            : k == "r"
              ? 2
              : k == "c"
                ? 3
                : 0.6) *
          (z.s > 4 ? 0.35 : 1) *
          (jn && z.m == jn.m ? 0.2 : 1)
        );
      });
      let x = rnd() * w.reduce((a, b) => a + b, 0);
      let i = 0;
      while (i < l.length - 1 && (x -= w[i]) > 0) i++;
      return l[i];
    };
    const N0 = jn ? this.cerca(jn, mapa) : [];
    const n = N0.length
      ? elegir(N0)
      : elegir(mapa.filter((z) => z.s > 2 && z.s < 5 && z.f > 4 && z.f < 9));
    const b0 = st & 3;
    const d = cierra ? pick([8, 10, 12]) : pick([2, 2, 2, 4, 4, 6]);
    const x: Adorno = d > 5 && tec.v && n.f ? "v" : "";
    const l: NotaImprovisada[] = [{ b: b0, d, n, m: n.m, t: "", x }];
    this.ultima = n;

    // a veces, un slide por la misma cuerda
    if (!cierra && d < 5 && tec.s && n.f && rnd() < 0.18) {
      const z = mapa.filter(
        (y) =>
          y.f &&
          y.s == n.s &&
          Math.abs(y.f - n.f) > 2 &&
          Math.abs(y.f - n.f) < 6 &&
          kind(y.m, c) != "t",
      );
      if (z.length) {
        const y = pick(z);
        l.push({ b: b0 + d, d: 4, n: y, m: y.m, t: "s", x: "" });
        this.ultima = y;
      }
    }
    // o un hammer-on o pull-off a una vecina
    if (l.length < 2 && !cierra && d < 5) {
      const z = this.cerca(n, mapa).filter(
        (y) => y.s == n.s && kind(y.m, c) != "t" && (y.f > n.f ? tec.h : tec.p),
      );
      if (z.length && rnd() < 0.35) {
        const y = pick(z);
        l.push({
          b: b0 + d,
          d: 2,
          n: y,
          m: y.m,
          t: y.f > n.f ? "h" : "p",
          x: "",
        });
        this.ultima = y;
      }
    }

    this.desde = st + l.reduce((a, e) => a + e.d, 0);
    if (--this.quedan < 1) {
      this.quedan = (3 + rnd() * 5) | 0;
      this.silencio = (8 + rnd() * 10) | 0;
    }
    return l;
  }
}
