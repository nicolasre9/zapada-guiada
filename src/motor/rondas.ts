/*
 * Las rondas: qué suena en cada vuelta de cuatro compases. En Frases, una
 * pregunta y su respuesta (imitala, cambiale el final, contestá con la tuya);
 * en Solo, la vuelta que toca del solo compuesto; en Riffs, los dos medios
 * del riff; en Libre, una consigna. Portado de la app original.
 */
import {
  NotasJuntas,
  SECCIONES_SOLO,
  armar,
  md,
  type Azar,
  type Evento,
  type EventoRiff,
  type Generador,
  type NotaMastil,
  type Riff,
  type VueltaSolo,
} from "@/core";

/** Una consigna del modo Libre: título, texto y desde qué nivel aparece. */
export type Consigna = readonly [titulo: string, texto: string, nivel: number];

/** La primera misión, en Libre: la tarjeta de la primera visita y, al empezar, la consigna. */
export const MISION: Consigna = [
  "Tu primera misión",
  "Hacé una frase de tres notas y terminá en reposo.",
  0,
];

export const CONSIGNAS: readonly Consigna[] = [
  [
    "Una nota por compás",
    "Elegí un punto de reposo en cada acorde y dejalo sonar hasta que cambie.",
    0,
  ],
  [
    "Tocá uno, callá uno",
    "Un compás con notas, el siguiente en silencio. El eco llena el hueco.",
    0,
  ],
  [
    "Tres veces igual",
    "Repetí la misma idea tres veces y en la cuarta cambiale solo el final.",
    0,
  ],
  [
    "Una sola nota",
    "Elegí una y hacé todo con el ritmo: corta, larga, repetida, con vibrato.",
    0,
  ],
  [
    "Nunca en el uno",
    "Esperá el primer golpe y entrá después. La frase respira mejor.",
    0,
  ],
  [
    "Quedate en el color",
    "Buscá un punto verde y sostenelo hasta que el acorde cambie por debajo.",
    1,
  ],
  ["Solo dos cuerdas", "Elegí dos cuerdas vecinas y no salgas de ahí.", 1],
  [
    "De grave a agudo",
    "Empezá abajo y guardá la nota más aguda para el último compás.",
    2,
  ],
  [
    "Tensá y soltá",
    "Tocá un punto coral y enseguida bajá a donde apunta la flecha.",
    3,
  ],
  [
    "Un solo golpe de púa",
    "Cada vez que cambies de traste en la misma cuerda, hacelo ligado.",
    0,
  ],
  [
    "Un bend por frase",
    "Guardalo para la nota más importante y sostenelo arriba.",
    0,
  ],
  [
    "Llegá deslizando",
    "Que la primera nota de cada frase venga de un slide.",
    0,
  ],
];

/** Lo que suena en una vuelta. */
export interface Vuelta {
  /** Compás de la canción donde empieza la ventana de cuatro. */
  bo: number;
  /** En Frases: 0 imitala, 1 cambiale el final, 2 contestá con la tuya. */
  k?: number;
  call?: Evento[] | EventoRiff[];
  ans?: Evento[] | EventoRiff[];
  /** En Libre, la consigna. */
  con?: Consigna;
  /** En Solo: la sección, cuál de sus vueltas y la zona clara. */
  sec?: number;
  j?: number;
  P?: NotaMastil[];
}

/** Lo que las rondas leen del estado de la app (en vivo). */
export interface EstadoRondas {
  mode: string;
  lvl: number;
  /** Subir la dificultad sola después de cada frase. */
  up?: boolean | number;
  dif: number;
  riff?: Riff | null;
}

export class Rondas {
  /** Lo que suena en cada vuelta; la -1 es lo que se muestra parado. */
  vueltas: Record<number, Vuelta> = {};
  /** La frase de Frases, de la que salen las preguntas. */
  base: Evento[] | null = null;
  /** Cuántas preguntas salieron de la base. */
  fase = 0;
  /** Cambiar en la próxima vuelta (otra frase, otra consigna). */
  forzar = false;
  /** Repetir la misma frase en vez de pasar a otra. */
  repetir = false;
  /** En Libre: la consigna que se pidió con la banda parada, para arrancar. */
  pedida: Consigna | null = null;
  /** El solo compuesto, vuelta por vuelta. */
  solo: VueltaSolo[] | null = null;
  /** La sección elegida del solo y si se practica sola. */
  seccion = 0;
  practicando = false;

  /** Las dobles y triples cuerdas de las frases y del solo. */
  readonly juntas: NotasJuntas;

  constructor(
    private g: Generador,
    private azar: Azar,
    private estado: () => EstadoRondas,
    /** Para subir la dificultad (guarda el estado). */
    private alSubir: (d: number) => void,
    /** Azar propio de las dobles cuerdas, para no cambiar las frases. */
    azarDeJuntas: Azar = azar,
  ) {
    this.juntas = new NotasJuntas(g, azarDeJuntas);
  }

  componer() {
    const J = this.juntas;
    this.solo = this.g.componerSolo().map((x) => {
      const climax = SECCIONES_SOLO[x.sec].e == 1;
      return this.g.conVentana(x.bo, () => ({
        ...x,
        call: J.resolver(J.marcar(x.call, climax), 0),
        ans: J.resolver(J.marcar(x.ans, climax), 2),
      }));
    });
  }

  /** Una frase nueva para Frases, a veces con una doble o triple cuerda. */
  nuevaBase(): Evento[] {
    return (this.base = this.juntas.marcar(this.g.nuevaBase()));
  }

  private elSolo(): VueltaSolo[] {
    if (!this.solo) this.componer();
    return this.solo!;
  }

  /** Las vueltas del solo que suenan: todas, o la sección que se practica. */
  serie(): VueltaSolo[] {
    const so = this.elSolo();
    return this.practicando ? so.filter((x) => x.sec == this.seccion) : so;
  }

  /** La vuelta de la sección elegida (para mostrar con la banda parada). */
  vueltaElegida(): VueltaSolo {
    return this.elSolo().find((x) => x.sec == this.seccion)!;
  }

  /** Los dos medios del riff sobre la ventana bo. */
  vueltaDeRiff(bo: number): Vuelta {
    const rf = this.estado().riff!;
    return this.g.conVentana(bo, () => ({
      bo,
      call: armar(this.g, rf, 0),
      ans: armar(this.g, rf, 2),
    }));
  }

  /** Las consignas de Libre para el nivel de ahora. */
  private consignas() {
    const S = this.estado();
    return CONSIGNAS.filter((c) => c[2] <= S.lvl);
  }

  /**
   * En Libre, con la banda parada: elige la consigna con la que va a
   * arrancar (otra que la pedida antes), sin que suene nada.
   */
  pedirConsigna(): Consigna {
    const l = this.consignas();
    const otras = l.filter((c) => c !== this.pedida);
    this.pedida = this.azar.elegir(otras.length ? otras : l);
    return this.pedida;
  }

  /** Prepara la vuelta R. */
  preparar(R: number) {
    const S = this.estado();
    const bo = md(R * 4, this.g.estado.song.c.length);
    if (S.mode == "base") {
      this.vueltas[R] = { bo };
      return;
    }
    if (S.mode == "riff") {
      this.vueltas[R] = this.vueltaDeRiff(bo);
      return;
    }
    if (S.mode == "solo") {
      const l = this.serie();
      this.vueltas[R] = l[R % l.length];
      return;
    }
    if (S.mode == "libre") {
      const l = this.consignas();
      const o = this.vueltas[R - 1];
      // cada consigna dura dos vueltas desde que aparece (también la pedida);
      // la que se pidió con la banda parada es la primera
      this.vueltas[R] = {
        bo,
        con:
          this.pedida ??
          (o && !this.forzar && !this.duroDos(R - 1)
            ? o.con
            : this.azar.elegir(l.filter((c) => !o || c !== o.con))),
      };
      this.pedida = null;
      this.forzar = false;
      return;
    }
    this.g.conVentana(bo, () => {
      if (!this.base || this.forzar || (this.fase > 2 && !this.repetir)) {
        if (S.up && this.fase > 2 && !this.forzar && S.dif < 10)
          this.alSubir(S.dif + 1);
        this.nuevaBase();
        this.fase = 0;
        this.forzar = false;
      }
      const k = this.fase++ % 3;
      const J = this.juntas;
      const call = this.g.encaja(this.base!, 0);
      this.vueltas[R] = {
        bo,
        k,
        call: J.resolver(call, 0),
        ans: J.resolver(
          k == 0
            ? this.g.encaja(call, 2)
            : k == 1
              ? this.g.respuestaQueCierra(call)
              : J.marcar(this.g.nuevaRespuesta()),
          2,
        ),
      };
    });
  }

  /** En Libre: si la consigna de la vuelta R ya venía de la anterior. */
  private duroDos(R: number): boolean {
    return R >= 1 && this.vueltas[R - 1]?.con === this.vueltas[R]?.con;
  }

  /**
   * En Libre: en cuántas vueltas, contando la R, cambia la consigna (1 o 2).
   * Cada una dura dos vueltas, salvo que se pida otra; si la que sigue ya
   * está preparada, se mira esa.
   */
  vueltasDeLaConsigna(R: number): number {
    const sig = this.vueltas[R + 1];
    if (sig) return sig.con !== this.vueltas[R]?.con ? 1 : 2;
    return this.forzar || this.duroDos(R) ? 1 : 2;
  }

  /** Con la banda parada: lo que se muestra (la vuelta -1) y dónde. */
  quieta() {
    const S = this.estado();
    this.vueltas = {};
    if (S.mode == "solo") {
      this.vueltas[-1] = this.vueltaElegida();
      this.g.bo = this.vueltas[-1].bo;
    }
    if (S.mode == "preg") {
      this.g.bo = 0;
      const base = this.base ?? this.nuevaBase();
      this.vueltas[-1] = {
        bo: 0,
        k: 1,
        call: this.juntas.resolver(base, 0),
        ans: this.juntas.resolver(this.g.respuestaQueCierra(base), 2),
      };
    }
    if (S.mode == "riff") this.vueltas[-1] = this.vueltaDeRiff(this.g.bo);
  }

  /** Al empezar a tocar. */
  empezar() {
    this.vueltas = {};
    this.fase = 0;
  }

  /** La ventana donde empieza la vuelta que sigue a R (para "el acorde que viene"). */
  ventanaSiguiente(R: number): number {
    const S = this.estado();
    if (S.mode == "solo" && this.solo) {
      const l = this.serie();
      return l[(R + 1) % l.length].bo;
    }
    return this.g.bo + 4;
  }
}
