/*
 * El oído de la app: abrir y cerrar la entrada de la guitarra, escucharla o
 * no, repartir cada medida entre el seguidor de notas y el afinador, y no
 * confundir la guitarra de la página con la tuya. Lo que se hace con cada
 * nota oída (mostrarla, grabarla) queda afuera. Portado de la app original.
 */
import {
  EntradaGuitarra,
  SeguidorDeNotas,
  suavizarNivel,
  type Apertura,
  type EventoDeNota,
  type Medida,
  type OpcionesEntrada,
} from "@/audio";

import type { FaseMicrofono } from "@/estado/microfono";

import { vePregunta, type EstadoTocada, type Marca } from "./tocada";

/** Lo que el oído lee del estado de la app. */
export interface EstadoOido {
  /** La entrada elegida ("" = la del sistema). */
  dev: string;
  /** Tocar con parlantes (cancelar el eco). */
  parl: boolean | number;
  /** Umbral de ruido, en dB. */
  gate: number;
}

/** Lo que el oído necesita saber de la tocada. */
export interface TocadaParaElOido {
  corriendo: boolean;
  marca: Marca | null;
  improvisa: boolean;
  sonando: unknown;
}

/**
 * Si la página está tocando lo que vos tenés que escuchar: la improvisación,
 * el ejemplo del solo o la primera mitad de la vuelta (la pregunta).
 * Mientras no arrancó la primera semicorchea también.
 */
export function tapaLaGuitarra(T: TocadaParaElOido, S: EstadoTocada) {
  if (!T.corriendo) return false;
  if (!T.marca) return true;
  if (T.improvisa || (S.mode == "solo" && S.who == "ej")) return true;
  return vePregunta(S) && (T.marca.s & 63) < 31;
}

/** Lo mínimo de la entrada que usa el oído (para poder probarlo sin audio). */
export interface Entrada {
  readonly abierta: boolean;
  abrir(ctx: AudioContext, o: OpcionesEntrada): Promise<Apertura>;
  configurar(umbral: number, afinador: boolean): void;
  cerrar(): void;
}

export interface DependenciasOido {
  /** Si el navegador deja usar el micrófono. */
  puede: boolean;
  estado: () => EstadoOido;
  /** Arranca el audio si hace falta y devuelve su contexto. */
  audio: () => AudioContext;
  /** La hora, en segundos. */
  reloj: () => number;
  /** Si la página está tocando algo que tapa tu guitarra. */
  tapada: () => boolean;
  /** Si la guitarra de la página suena ahora mismo. */
  paginaSuena: () => boolean;
  /** Si el mapa está apagado (no se muestra lo que tocás). */
  mudo: () => boolean;
  /** Si hay una nota tuya a la que atribuirle un bend. */
  hayNotaAnterior: () => boolean;
  alNota: (e: Extract<EventoDeNota, { k: "nota" }>) => void;
  alBend: (e: Extract<EventoDeNota, { k: "bend" }>) => void;
  alVibrato: () => void;
  /** Se oyó una nota tuya (aunque el mapa esté apagado): para la barra y Probar. */
  oyo: (m: number) => void;
  /** Si hace rato que no llega nada más fuerte que el umbral. */
  senalBaja: (baja: boolean) => void;
  /** Lo que muestran la barra y el panel de la guitarra. */
  mostrar: (x: {
    escuchando?: boolean;
    fase: FaseMicrofono;
    mensaje: string;
  }) => void;
  nivel: (db: number) => void;
  dispositivos: (
    lista: { id: string; nombre: string }[],
    actual: string,
  ) => void;
  /** La entrada elegida ya no está: queda la del sistema. */
  olvidarDispositivo: () => void;
  /** Si el panel de la guitarra (para ver el nivel) está abierto. */
  panelDeGuitarra: () => boolean;
  /** Si el afinador sigue abierto. */
  afinadorAbierto: () => boolean;
  /** Abrir Ajustes en la guitarra (cuando no hay micrófono, por ejemplo). */
  abrirAjustes: () => void;
  afinador: {
    abrir(): void;
    escuchando(): void;
    sinMicrofono(motivo: string): void;
    oir(a: { f: number; c: number }, t: number): void;
  };
  /** Para que la banda deje de sonar al abrir el afinador. */
  pararBanda: () => void;
  crearEntrada?: (
    alMedir: (m: Medida) => void,
    alDesconectar: () => void,
  ) => Entrada;
}

const MENSAJE_QUIETO =
  "El audio se analiza en tu computadora y no se guarda ni se envía.";
const MENSAJE_ESCUCHANDO = "Escuchando. Tocá una nota por vez.";

/** Cuántos segundos sin nada más fuerte que el umbral es "señal muy baja". */
export const ESPERA_SIN_SENAL = 4;

export class OidoDeLaApp {
  /** Si se está escuchando la guitarra para mostrar lo que tocás. */
  escuchando = false;
  /** Si el afinador está escuchando. */
  afinando = false;
  private seguidor: SeguidorDeNotas;
  private entrada: Entrada;
  /** Nivel de la entrada, suavizado, en dB. */
  private bajo = 0;
  /** Cuándo sonó la guitarra de la página por última vez. */
  private oyoLaPagina = -9;
  /** Cuándo se oyó tu última nota (para el vibrato). */
  private ultimaOida = 0;
  private abriendo: Promise<string> | null = null;
  /** Cuándo llegó algo más fuerte que el umbral por última vez. */
  private conSenal = 0;
  private baja = false;

  constructor(private d: DependenciasOido) {
    this.seguidor = new SeguidorDeNotas((e) => this.alEvento(e));
    const crear =
      d.crearEntrada ?? ((m, x) => new EntradaGuitarra(m, x) as Entrada);
    this.entrada = crear(
      (z) => this.medir(z),
      () => {
        this.escuchando = false;
        this.cerrar();
        this.mostrar("La entrada se desconectó.");
      },
    );
  }

  get abierta() {
    return this.entrada.abierta;
  }

  /**
   * Lo que muestra el panel de la guitarra: el mensaje de siempre o, si no
   * está escuchando, el de un error (permiso, desconexión).
   */
  mostrar(error?: string) {
    const fase: FaseMicrofono = this.escuchando
      ? "escuchando"
      : error
        ? "error"
        : "apagado";
    this.d.mostrar({
      escuchando: this.escuchando,
      fase,
      mensaje: error || (this.escuchando ? MENSAJE_ESCUCHANDO : MENSAJE_QUIETO),
    });
    if (fase != "escuchando") this.marcarBaja(false);
    else this.conSenal = this.d.reloj();
  }

  private marcarBaja(baja: boolean) {
    if (baja == this.baja) return;
    this.baja = baja;
    this.d.senalBaja(baja);
  }

  /** Mientras la guitarra de la página suena (y un poco después), no escucha la tuya. */
  sordo() {
    const ahora = this.d.reloj();
    if (this.d.paginaSuena()) this.oyoLaPagina = ahora;
    if (ahora - this.oyoLaPagina < 0.35) return true;
    return this.d.tapada();
  }

  private alEvento(e: EventoDeNota) {
    if (!this.escuchando || this.afinando) return;
    const d = this.d;
    if (e.k == "nota") {
      if (this.sordo()) return;
      d.oyo(e.m);
      if (d.mudo()) return;
      this.ultimaOida = d.reloj();
      d.alNota(e);
    } else if (e.k == "bend") {
      if (this.sordo() || !d.hayNotaAnterior()) return;
      this.ultimaOida = d.reloj();
      d.alBend(e);
    } else if (this.ultimaOida && d.reloj() - this.ultimaOida < 2)
      d.alVibrato();
  }

  private umbral() {
    return 10 ** (this.d.estado().gate / 20);
  }

  /** Cada medida del oído (cada ~15 ms): el nivel, y la altura al afinador o al seguidor. */
  medir(z: Medida) {
    const thr = this.umbral();
    this.bajo = suavizarNivel(this.bajo, z.rms);
    if (this.d.panelDeGuitarra()) this.d.nivel(this.bajo);
    if (this.escuchando && !this.afinando) {
      const ahora = this.d.reloj();
      if (this.bajo > this.d.estado().gate) this.conSenal = ahora;
      this.marcarBaja(ahora - this.conSenal > ESPERA_SIN_SENAL);
    }
    this.entrada.configurar(thr, this.afinando);
    if (this.afinando) {
      this.d.afinador.oir({ f: z.f, c: z.c }, this.d.reloj());
      return;
    }
    this.seguidor.paso(z.f, z.c, z.rms, this.d.reloj(), thr, z.ahora, z.agudos);
  }

  private async abrir(): Promise<string> {
    const ctx = this.d.audio();
    this.seguidor.reset();
    const S = this.d.estado();
    const r = await this.entrada.abrir(ctx, {
      dispositivo: S.dev,
      ecos: S.parl as boolean,
      umbral: this.umbral(),
      afinador: this.afinando,
    });
    if (r.error || !("actual" in r)) return r.error;
    if (r.volvioAlSistema) this.d.olvidarDispositivo();
    this.d.dispositivos(r.dispositivos, r.actual);
    return "";
  }

  /** Cierra la entrada si nadie la está usando. */
  cerrar() {
    if (this.escuchando || this.afinando) return;
    this.entrada.cerrar();
    this.d.nivel(-99);
  }

  /** Abre la entrada (si no estaba). Devuelve el error, o "". */
  activar(): Promise<string> {
    if (this.entrada.abierta) return Promise.resolve("");
    return (this.abriendo ??= this.abrir().finally(() => {
      this.abriendo = null;
    }));
  }

  /** El botón "Escuchar mi guitarra": empieza o deja de escuchar. */
  async alternar() {
    if (!this.d.puede) {
      this.d.abrirAjustes();
      return;
    }
    if (this.escuchando) {
      this.escuchando = false;
      this.cerrar();
      this.mostrar();
      return;
    }
    this.d.mostrar({ fase: "pidiendo", mensaje: "Pidiendo permiso…" });
    const e = await this.activar();
    this.escuchando = !e;
    this.mostrar(e);
    if (e && !this.d.panelDeGuitarra()) this.d.abrirAjustes();
  }

  /** Al cambiar la entrada o los parlantes: la cierra y la abre de nuevo. */
  async reabrir() {
    if (!this.entrada.abierta) return;
    const m = this.escuchando;
    const a = this.afinando;
    this.escuchando = this.afinando = false;
    this.cerrar();
    const e = await this.activar();
    this.escuchando = m && !e;
    this.afinando = a;
    this.mostrar(e);
  }

  /** Al abrir o cerrar el afinador. */
  async afinador(abierto: boolean) {
    const d = this.d;
    if (!abierto) {
      this.afinando = false;
      this.seguidor.reset();
      this.cerrar();
      return;
    }
    d.pararBanda();
    d.afinador.abrir();
    if (!d.puede) return;
    this.afinando = true;
    const e = await this.activar();
    if (e) {
      this.afinando = false;
      d.afinador.sinMicrofono(e);
    } else if (!d.afinadorAbierto()) {
      this.afinando = false;
      this.cerrar();
    } else d.afinador.escuchando();
  }
}
