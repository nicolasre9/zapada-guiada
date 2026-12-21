/*
 * Lo que tocás: cada nota que suena en el mástil (tocada en la pantalla, oída
 * por el micrófono o tocada por la página), dónde viene la mano, qué nota se
 * resalta, qué se graba para la devolución y la frase que se cierra al hacer
 * una pausa. El sonido y el dibujo del mástil quedan afuera. Portado de la app
 * original.
 */
import {
  kind,
  ubicarNota,
  type Acorde,
  type NotaMastil,
  type TipoDeNota,
} from "@/core";

import {
  PISTA_TENSION,
  posicion,
  textoDeBend,
  textoDeFrase,
  textoDeFraseConPista,
  textoDeNota,
  textoFueraDeLaVista,
} from "./textos";
import type { Marca, NotaGrabada } from "./tocada";

/** El número de una nota en el mástil (cuerda y traste). */
export const idDeNota = (n: { s: number; f: number }) => (n.s - 1) * 18 + n.f;

/** Lo que se lee y se cambia del estado de la app. */
export interface EstadoToques {
  mode: string;
  who?: string;
  /** Las luces de la costa: el final de cada frase (r, c o t). */
  luces: string;
  /** Las pistas de la primera visita que ya salieron (t, l y m). */
  pis?: string;
}

export interface DependenciasToques {
  estado: () => EstadoToques;
  /** La tocada: si corre, el paso que suena y lo que vas tocando. */
  tocada: {
    readonly corriendo: boolean;
    readonly marca: Marca | null;
    grabadas: NotaGrabada[];
  };
  /** El acorde del compás que se ve, y cómo se escribe. */
  acorde: () => Acorde;
  cifrado: () => string;
  /** Las notas del mapa sobre un acorde. */
  mapa: (c: Acorde) => readonly NotaMastil[];
  /** Todas las notas del mástil. */
  todas: readonly NotaMastil[];
  primerTraste: () => number;
  ultimoTraste: () => number;
  /** Si la altura está en el mapa sobre ese acorde. */
  vale: (m: number, c: Acorde) => boolean;
  /** Los nombres de las notas (cambian con el tono). */
  nombres: readonly string[];
  /** La hora, en segundos, y la del audio que se oye ahora. */
  ahora: () => number;
  horaDelAudio: () => number;
  /** Suma un toque a la estela del mástil. */
  registrarToque: (i: number, tipo: TipoDeNota) => void;
  posicion: (texto: string) => void;
  texto: (texto: string) => void;
  guardar: () => void;
  /** Volver a dibujar el mástil. */
  redibujar: () => void;
  /** En el modo Solo se guarda todo lo que tocás, para el resumen. */
  alTocarEnElSolo: (m: number) => void;
}

/** Cuánto antes llega el micrófono que el dedo (en segundos). */
const DEMORA_DEL_MICROFONO = 0.09;

export class LoQueTocas {
  /** La última nota que sonó en el mástil (para los bends del micrófono). */
  ultima: NotaMastil | null = null;
  /** La nota que se resalta un momento (la que tocaste o la del ejemplo). */
  resaltada: number | null = null;
  /** La última que tocaste vos (de ahí salen las sugerencias de enlaces). */
  mia: number | null = null;
  /** Las últimas notas: dicen dónde está la mano. */
  private oidas: { s: number; f: number; t: number }[] = [];
  /** Los tipos de nota de la frase que estás tocando. */
  private frase: TipoDeNota[] = [];
  /** Lo último de la página que se mostró en el mástil. */
  private vista: unknown = null;
  private apagar: ReturnType<typeof setTimeout> | undefined;
  private pausa: ReturnType<typeof setTimeout> | undefined;

  constructor(private d: DependenciasToques) {}

  private enLaVista(n: { f: number }) {
    return n.f >= this.d.primerTraste() && n.f <= this.d.ultimoTraste();
  }

  /** Una nota que suena, de quien sea. Tras una pausa se cierra la frase. */
  nota(n: NotaMastil) {
    if (!this.enLaVista(n)) return;
    const d = this.d;
    this.ultima = n;
    const t = d.ahora();
    this.oidas.push({ s: n.s, f: n.f, t });
    if (this.oidas.length > 8) this.oidas.shift();
    d.registrarToque(idDeNota(n), kind(n.m, d.acorde()));
    d.posicion(posicion(n.s, n.f));
    clearTimeout(this.pausa);
    this.pausa = setTimeout(() => this.cerrarFrase(), 1900);
  }

  /**
   * Al dibujar: si la página pasó a otra nota (`sonando`), se cuenta la que se
   * ve (`n`, nula si no se muestra).
   */
  verSonando(sonando: unknown, n: NotaMastil | null) {
    if (sonando === this.vista) return;
    this.vista = sonando;
    if (n) {
      this.nota(n);
      this.mia = null;
    }
  }

  private resaltar(n: NotaMastil, ms: number, mia: boolean) {
    this.resaltada = n.i;
    this.nota(n);
    if (mia) this.mia = idDeNota(n);
    this.d.redibujar();
    clearTimeout(this.apagar);
    this.apagar = setTimeout(() => {
      this.resaltada = null;
      this.d.redibujar();
    }, ms);
  }

  /** Resaltar un momento la nota de un ejemplo (oír un tipo de nota). */
  mostrar(n: NotaMastil) {
    this.resaltar(n, 900, false);
  }

  /**
   * Tocaste una nota (en la pantalla o con la guitarra, `mic`): se resalta,
   * suma a la frase, se explica y, si la banda toca, se graba para la devolución.
   */
  tocar(n: NotaMastil, mic: boolean) {
    const d = this.d;
    const c = d.acorde();
    const k = kind(n.m, c);
    this.resaltar(n, 420, true);
    this.frase.push(k);
    const enElMapa = d.vale(n.m, c);
    let msg = textoDeNota(n, c, d.cifrado(), enElMapa, d.nombres);
    // la primera tensión: qué es la flecha coral que sale de ella
    if (k == "t" && enElMapa && this.pista("t")) msg += " " + PISTA_TENSION;
    const T = d.tocada;
    if (!(T.corriendo && T.marca)) {
      d.texto(msg);
      return;
    }
    const M = T.marca;
    const dentro = Math.min(1, Math.max(0, (d.horaDelAudio() - M.t) / M.sp));
    const o = Math.max(
      0,
      (M.s & 63) + dentro - (mic ? DEMORA_DEL_MICROFONO / M.sp : 0),
    );
    const S = d.estado();
    if (S.mode == "libre" || (S.mode == "solo" && S.who == "yo") || o >= 31) {
      T.grabadas.push({ o, m: n.m, k });
      if (S.mode == "solo") d.alTocarEnElSolo(n.m);
      d.texto(msg);
    }
  }

  /** La misma altura está en varias cuerdas: se elige según dónde viene la mano. */
  dondeCae(m: number) {
    const mapa = new Set(this.d.mapa(this.d.acorde()).map((n) => n.i));
    return ubicarNota(
      this.d.todas.filter((n) => n.m == m && this.enLaVista(n)),
      this.oidas,
      this.d.ahora(),
      (n) => mapa.has(n.i),
    );
  }

  /** Una nota oída por el micrófono. Devuelve dónde cayó en el mástil, o null. */
  oir(m: number): NotaMastil | null {
    const n = this.dondeCae(m);
    if (n) {
      this.tocar(n, true);
      return n;
    }
    const d = this.d;
    const x = textoFueraDeLaVista(
      m,
      d.ultimoTraste(),
      d.acorde(),
      d.cifrado(),
      d.nombres,
    );
    d.posicion(x.posicion);
    d.texto(x.texto);
    return null;
  }

  /** La última nota se estiró con un bend hasta m. */
  oirBend(m: number) {
    if (!this.ultima) return;
    const d = this.d;
    const c = d.acorde();
    const k = kind(m, c);
    const g = d.tocada.grabadas;
    if (g.length) Object.assign(g[g.length - 1], { m, k });
    if (this.frase.length) this.frase[this.frase.length - 1] = k;
    const x = textoDeBend(m, this.ultima, c, d.cifrado(), d.nombres);
    d.posicion(x.posicion);
    d.texto(x.texto);
  }

  /** Tras una pausa: una frase de más de dos notas prende una luz en la costa. */
  cerrarFrase() {
    const f = this.frase;
    if (f.length > 2) {
      const k = f[f.length - 1];
      const S = this.d.estado();
      const primera = !S.luces;
      S.luces = (S.luces + k).slice(-40);
      // en Libre, la misión de la primera visita y la primera luz
      const mision = S.mode == "libre" && k == "r" && this.pista("m");
      const luz = primera && this.pista("l");
      this.d.guardar();
      if (S.mode == "libre")
        this.d.texto(
          mision || luz
            ? textoDeFraseConPista(f.length, k, { mision, luz })
            : textoDeFrase(f.length, k),
        );
    }
    this.frase = [];
  }

  /**
   * Si la pista `p` de la primera visita todavía no salió. La da por salida
   * (se guarda con lo que sigue).
   */
  private pista(p: string) {
    const S = this.d.estado();
    if (S.pis == null || S.pis.includes(p)) return false;
    S.pis += p;
    return true;
  }

  /** Al cambiar de canción, modo o zona: no hay última nota. */
  olvidar() {
    this.ultima = null;
  }
}
