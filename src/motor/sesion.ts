/*
 * La sesión: une las piezas de src/motor con las tiendas de la pantalla. Lleva
 * el reloj (empezar, parar, cada paso y cada cuadro), los controles de la
 * barra, las acciones que React pide por el puente y lo que hay que rehacer
 * cuando cambia un ajuste. Es la traducción a TypeScript de la app original
 * (el app.js de antes), sin cambios de comportamiento.
 */
import {
  MotorAudio,
  Reloj,
  bajarMuestras,
  conSwing,
  puedeUsarMicrofono,
} from "@/audio";
import { faseDe } from "@/components/app/fase";
import { espacioDeLaBanda, marcarConPuntero } from "@/components/app/teclas";
import { sugeridas as sugerir } from "@/components/mastil/enlaces";
import {
  CIFRADO_SOSTENIDOS,
  GENEROS,
  Generador,
  MODOS,
  NIVELES_DIFICULTAD,
  NOTAS_SOSTENIDOS,
  SECCIONES_SOLO,
  TODAS_LAS_NOTAS,
  acorde as acordeBase,
  armar as armarRiff,
  crearAzar,
  type Evento,
  dedoDe,
  enNumeros,
  formasDeLaCancion,
  kind,
  manoDeZona,
  manoInicial,
  md,
  moverMano,
  nombreAcorde,
  conNotas,
  notacionDe,
  nuevoRiff,
  raizDelRiff,
  semilla,
  textoDeZonas,
  tomaVacia,
  versiones as versionesBase,
  zonasElegidas,
  type Acorde,
  type AcordeId,
  type NotaMastil,
  type Riff,
  type Tema,
  type Toma,
} from "@/core";
import * as afinador from "@/estado/afinador";
import { tiendaCompas } from "@/estado/compas";
import { ahora, registrarToque, tiendaMastil } from "@/estado/mastil";
import { tiendaMicrofono } from "@/estado/microfono";
import { abrirPanel, textoDe, tiendaPantalla } from "@/estado/pantalla";
import { acciones, registrarAcciones } from "@/estado/puente";
import {
  dejarRegistro,
  olvidarRegistro,
  registrada,
  tiendaRegistro,
} from "@/estado/registro";
import { tiendaRiff } from "@/estado/riff";
import { tiendaSolo } from "@/estado/solo";
import { tiendaTablatura, VELOCIDAD_LENTA } from "@/estado/tablatura";
import { agregarEnElCursor, tiendaToma } from "@/estado/toma";
import {
  guardarToma,
  iniciarTomas,
  nombreNuevo,
  MAX_TOMAS,
  hayLugar,
  nuevoId,
  tiendaTomas,
  tomaGuardada,
} from "@/estado/tomas";
import {
  iniciarEstado,
  publicar,
  tiendaZapada,
  type EstadoZapada,
  yaVisto,
} from "@/estado/zapada";

import { Banda, type SonidoGuitarra } from "./banda";
import {
  MAX_COMPASES,
  abrir,
  actualizarPropia,
  agregarCompas,
  borrarCancion,
  cancionNueva,
  cambiarAcordes,
  cambiarEscala,
  cambiarGenero,
  cambiarTono,
  guardarCancion,
  pisaA,
  ponerAcorde,
  quitarCompas,
  quitarPropia,
  renombrarPropia,
  reponerPropia,
  sorprender,
  temaDe,
  transponer,
} from "./cancion";
import {
  claveDeTecnica,
  escenaDelMastil,
  escenaDelRiff,
  laQueSigue,
  tecnicaDe,
  zonaDelSolo,
  type NotaDeFrase,
} from "./escena";
import { EditorDeRiff } from "./fabrica";
import { Grabadora, doblarSuelta, sumarSuelta } from "./grabadora";
import { HistorialDeCanciones } from "./historial";
import { Improvisador } from "./improvisacion";
import { OidoDeLaApp, tapaLaGuitarra } from "./oido";
import { Reproductor } from "./reproductor";
import { MISION, Rondas } from "./rondas";
import { SonidoDeLaApp, type NotaQueSuena } from "./sonido";
import { resumenDelSolo, textoDeTipo, textoEnReposo, traste } from "./textos";
import {
  eventosDeFrase,
  MAX_FRASES,
  mismaFrase,
  nombreDeFrase,
  notasDeFrase,
} from "@/estado/frases";
import {
  Tocada,
  avisosDelPaso,
  vePregunta,
  veRespuesta,
  type AcordeConNombre,
} from "./tocada";
import { LoQueTocas, idDeNota } from "./toques";
import { botones, compases, notaDelRiff, tablatura } from "./vista";

type Toque = "r" | "c" | "t";

const NINGUNA_A_LA_VISTA: Record<Toque, string> = {
  r: "Con las notas a la vista no hay reposos sobre este acorde.",
  c: "Con las notas a la vista no hay notas de color sobre este acorde: para verlas, sumá notas en Ajustes > Notas.",
  t: "Con las notas a la vista no hay tensiones sobre este acorde: para verlas, sumá notas en Ajustes > Notas.",
};

export function iniciarZapada() {
  /* ---------- núcleo ---------- */
  const azar = crearAzar();
  const limitar = (x: number, a: number, b: number) =>
    Math.max(a, Math.min(b, x));
  /* NOM y CI cambian según el tono (ponerNombres): el resto los lee en vivo */
  const NOM: string[] = [...NOTAS_SOSTENIDOS];
  const CI: string[] = [...CIFRADO_SOSTENIDOS];
  /* el acorde del núcleo, más su nombre según la notación del tono actual */
  const acordes: Record<string, AcordeConNombre> = {};
  const acorde = (id: AcordeId): AcordeConNombre =>
    (acordes[id] ??= ((c) => ({
      ...c,
      get n() {
        return nombreAcorde(c, CI);
      },
    }))(acordeBase(id)));
  function ponerNombres(k: Tema["k"]) {
    const n = notacionDe(k, S.nn);
    NOM.splice(0, 12, ...n.notas);
    CI.splice(0, 12, ...n.cifrado);
  }
  const versiones = (id: AcordeId, full: readonly number[]) =>
    versionesBase(id, full, CI);
  const nombre = (x: number) => NOM[md(x)];

  /* S es el estado de la tienda (src/estado/zapada), no una copia: se lo cambia
     en el lugar y guardar() lo publica (una copia nueva, para que React se
     entere); cuando la tienda cambia, S y el generador apuntan al estado nuevo. */
  let S: EstadoZapada = iniciarEstado();
  iniciarTomas();
  /* la grabadora de tomas (en Libre): se usa desde la tocada, el mástil y la barra */
  const GR = new Grabadora();
  /** La canción, el tempo y el acompañamiento de lo que se va tocando. */
  let alGrabar: {
    cancion: Tema;
    bpm: number;
    clic: boolean;
    guardable: boolean;
  } | null = null;
  /** El acorde de cada compás desde que arrancó la banda. */
  let acordesTocados: string[] = [];
  /** La última nota tocada con la banda parada: en qué toma y a qué hora. */
  let suelta: { id: string; t: number } | null = null;
  /** El compás elegido en el editor de la canción. */
  let sel = 0;
  let formas: Record<string, ReturnType<typeof versiones>> = {};
  const G = new Generador(S, azar);
  tiendaZapada.subscribe((n) => {
    S = n;
    G.estado = n;
  });
  /** Mientras se publica lo propio, no se reacciona como si fuera de React. */
  let eco = false;
  const guardar = () => {
    actualizarPropia(S);
    eco = true;
    try {
      publicar(S);
    } finally {
      eco = false;
    }
  };
  /* G.bo: en qué compás de la canción empieza la ventana de cuatro que suena */
  const total = () => S.song.c.length;
  const indice = (b: number) => md(G.bo + b, total());
  const idDelCompas = (b: number) => S.song.c[indice(b)];
  const ch = (b: number) => acorde(idDelCompas(b));
  const formasDe = (i: number) =>
    (formas[S.song.c[i]] ??= versiones(S.song.c[i], G.cf));
  const formaDelCompas = (i: number) => {
    const v = formasDe(i);
    return v[Math.min(S.song.v[i] || 0, v.length - 1)];
  };
  const forma = (b: number) => formaDelCompas(indice(b));
  const cifrado = (b: number) => forma(b)[0];
  const conVentana = <T>(b: number, f: () => T) => G.conVentana(b, f);
  const tonica = () => S.song.k.r;
  /** El acorde de la tónica: el primero de la canción, o el de la escala. */
  const casa = (): AcordeId => {
    const k = S.song.k;
    const i = S.song.c.findIndex(
      (c) => acorde(c).r == k.r && !acorde(c).t.includes(6),
    );
    return i < 0
      ? ((k.r + ":" + (MODOS[k.mo].m ? "m" : "M")) as AcordeId)
      : S.song.c[i];
  };
  /** En Base y Riff el mapa queda en el agua: no se muestra lo que tocás. */
  const muda = () => S.mode == "base" || S.mode == "riff";
  const escalaSobre = (c: Acorde) => G.escalaSobre(c);
  const mapa = (c: Acorde) => G.notasSobre(c);
  const primerTraste = () => G.primerTraste;
  const ultimoTraste = () => G.ultimoTraste;
  function actualizarNotas() {
    ponerNombres(S.song.k);
    formas = {};
    G.actualizar();
  }
  const todasLasZonas = () => S.zona == "todo";
  const zonasALaVista = () =>
    (zonasElegidas(S.zona) ?? []).every((z) => G.zonasVisibles().includes(z));

  /* ---------- solo entero ---------- */
  const SEC = SECCIONES_SOLO;
  /** Lo que tocaste en el solo (para el resumen). */
  let delSolo: { m: number; sec: number }[] = [];
  const RO = new Rondas(
    G,
    azar,
    () => S,
    (d) => ponerDificultad(d),
    crearAzar(),
  );
  const IM = new Improvisador(azar);
  const componer = () => RO.componer();
  /** La zona clara del solo que suena (o de la sección elegida). */
  const zonaClara = (): NotaMastil[] => {
    if (!RO.solo) componer();
    return (
      RO.vueltas[TOC.actual.R]?.P ||
      RO.solo!.find((x) => x.sec == seccionActual())!.P
    );
  };
  const seccionActual = () =>
    TOC.corriendo && RO.vueltas[TOC.actual.R]?.sec != null
      ? RO.vueltas[TOC.actual.R].sec!
      : RO.seccion;
  const veRta = () => veRespuesta(S);
  const vePreg = () => vePregunta(S);
  /* el acorde que sigue, aunque la vuelta próxima arranque en otro compás */
  const siguiente = (b: number): [string, AcordeConNombre] => {
    if (b < 3 || !TOC.corriendo) return [cifrado(b + 1), ch(b + 1)];
    const bo = RO.ventanaSiguiente(TOC.actual.R);
    return conVentana(bo, () => [cifrado(0), ch(0)]);
  };

  /* ---------- sonido ---------- */
  const M = new MotorAudio();
  const RJ = new Reloj();
  const BA = new Banda(M);
  let C!: AudioContext;
  bajarMuestras();
  const armar = (rf: Riff, h: number) => armarRiff(G, rf, h);
  const SO: SonidoDeLaApp = new SonidoDeLaApp({
    estado: () => S,
    motor: M,
    banda: BA,
    reloj: RJ,
    acorde: (b) => ch(b),
    trastes: (b) => forma(b)[1],
    trastesDelCompas: (i) => formaDelCompas(i)[1],
    seccion: (R) => SEC[RO.vueltas[R].sec!],
    armarRiff: (rf, h) => armar(rf, h) as unknown as NotaQueSuena[],
    corriendo: () => !!TOC.corriendo,
    alSonarSola: (e) => {
      TOC.sonando = e as never;
      marcarNota();
      dibujarMastil();
    },
    alCallar: () => {
      TOC.sonando = null;
    },
  });
  function audio() {
    SO.iniciar();
    C = SO.ctx!;
  }
  // mientras suena una toma, el tempo es el de la toma
  const sincronizar = () => {
    if (!RP.toma) SO.sincronizar();
  };
  const volumenes = () => SO.volumenes();

  /* ---------- reloj ---------- */
  function finale(t: number) {
    const c = acorde(casa());
    BA.final(t, c, versiones(c.id, G.cf)[0][1]);
  }
  /* la tocada: qué suena en cada semicorchea y qué se muestra cuando suena */
  const TOC: Tocada = new Tocada({
    estado: () => S,
    g: G,
    rondas: RO,
    improvisador: IM,
    acorde: ch,
    mapa,
    swing: (b) => SO.swing(b),
    juntas: (n, d, c) => RO.juntas.alImprovisar(n, d, c),
    ligar: (l, k, t, sp) => SO.ligada(l as never, k, t, sp),
    banda: (st, t, sp) => SO.paso(st, t, sp),
    final: (t) => finale(t),
    anotar: (st, e) => {
      if (GR.grabando) GR.deLaPagina(st, e);
    },
  });
  /* el reproductor de tomas: con el reloj de la banda, cuando la banda no toca */
  /** Cómo toca la guitarra cada compás de la canción de la toma que suena. */
  let formasDeLaToma: (readonly number[])[] = [];
  const swingDeLaToma = (b: number) =>
    RP.toma && GENEROS[RP.toma.cancion.g].sw ? conSwing(b) : b;
  const RP: Reproductor = new Reproductor({
    puntear: (p, t, sp, juntas) =>
      SO.punteo(p.notas, t, sp, swingDeLaToma, juntas),
    acompanar: (k, t, sp) => {
      const x = RP.toma!;
      if (x.acomp == "clic") {
        if (!(k & 3)) BA.clic(t, !(k & 15));
        return;
      }
      const i = (x.desde + (k >> 4)) % x.cancion.c.length;
      SO.pasoDeToma({
        k,
        t,
        sp,
        cancion: x.cancion,
        acorde: acorde(x.cancion.c[i]),
        trastes: formasDeLaToma[i],
      });
    },
    swing: swingDeLaToma,
    bucle: () => tiendaToma.getState().repetir,
  });
  /* el reloj llama a cuenta en cada negra de la entrada y a paso en cada semicorchea */
  const cuenta = (n: number, t: number) => {
    BA.cuenta(n, t);
    TOC.cuenta(n, t);
  };
  const paso = (nt: number) => TOC.programar(nt);
  function cuadro() {
    if (!TOC.corriendo) return;
    if (TOC.fin != null && C.currentTime > TOC.fin) {
      parar(true);
      return;
    }
    const now = C.currentTime - (C.outputLatency || 0);
    for (const x of TOC.sonado(now)) {
      if (x.tipo == "nota") {
        TOC.sonando = x;
        dibujarMastil();
        marcarNota();
      } else if (x.tipo == "cuenta")
        tiendaPantalla.setState({
          preparando: false,
          trabado: false,
          cuenta: x.c,
        });
      else if (x.tipo == "fin") {
        TOC.marca = null;
        TOC.sonando = null;
        progreso(-1);
        {
          const i = S.song.c.indexOf(casa());
          G.bo = i < 0 ? G.bo : i & ~3;
          TOC.actual.b = i < 0 ? TOC.actual.b : i & 3;
        }
        TOC.actual.R = -1;
        resumen();
        acordeArriba();
        dibujarMastil();
        marcarNota();
        progresoDelSolo(1e3);
      } else {
        if (!TOC.marca)
          tiendaPantalla.setState({
            preparando: false,
            trabado: false,
            cuenta: null,
          });
        TOC.marca = x;
        alPaso(x.s);
        // si ya no entra más, queda sin guardar y se sigue en otro registro
        if (GR.llena(x.s)) {
          cerrarRegistro();
          abrirRegistro(x.s);
        }
      }
    }
    // en la cuenta de entrada, si ya tocaste algo, la tablatura también avanza
    if (!TOC.marca && GR.inicio < 0)
      tiendaRegistro.setState({
        ahora: TOC.semicorcheaDe(now, false)! - GR.inicio,
      });
    const z = TOC.progreso(now);
    if (z != null) {
      progreso(z);
      if (S.mode == "libre") {
        const v = RO.vueltasDeLaConsigna(TOC.marca!.s >> 6);
        if (tiendaPantalla.getState().vueltasConsigna !== v)
          tiendaPantalla.setState({ vueltasConsigna: v });
      }
      if (GR.grabando)
        tiendaRegistro.setState({
          ahora: TOC.marca!.s - (TOC.marca!.s & 63) + z - GR.inicio,
        });
      if (S.mode == "solo")
        progresoDelSolo((TOC.marca!.s - (TOC.marca!.s & 63) + z) / 64);
    }
    requestAnimationFrame(cuadro);
  }
  function empezar() {
    pararToma();
    audio();
    // la primera vez en Libre, la misión de la tarjeta sigue como consigna
    if (S.mode == "libre" && !yaVisto(S.vis, "libre") && !S.pis.includes("m"))
      RO.pedida ??= MISION;
    delSolo = [];
    quieta();
    M.precargar(
      new Set(
        (S.mode == "solo"
          ? RO.solo!.flatMap((x) => [...x.call, ...x.ans])
          : S.mode == "preg"
            ? (RO.vueltas[-1].call as Evento[])
            : []
        ).flatMap((e) => [e.n.m, ...(e.j ?? []).map((n) => n.m)]),
      ),
    );
    TOC.empezar();
    acordesTocados = [];
    abrirRegistro(0);
    callar();
    acordeArriba();
    // el botón ya sirve para cancelar; sobre el mástil se ve que se prepara
    // el sonido y después la cuenta
    textoDe("tocar").textContent = "Parar";
    tiendaPantalla.setState({
      preparando: true,
      trabado: false,
      cuenta: null,
      consigna: null,
    });
    clearTimeout(esperaAudio);
    esperaAudio = setTimeout(() => {
      if (TOC.corriendo && tiendaPantalla.getState().preparando)
        tiendaPantalla.setState({ trabado: true });
    }, ESPERA_AUDIO);
    RJ.iniciar({ bpm: S.bpm, cuenta: 4, alContar: cuenta, alPaso: paso });
    requestAnimationFrame(cuadro);
    if (S.mode == "riff") publicarRiff();
  }
  /** Cuánto se espera a que arranque el sonido antes de avisar, en ms. */
  const ESPERA_AUDIO = 4000;
  let esperaAudio: ReturnType<typeof setTimeout> | undefined;
  function parar(termino?: boolean) {
    clearTimeout(esperaAudio);
    tiendaPantalla.setState({
      preparando: false,
      trabado: false,
      cuenta: null,
      consigna: null,
    });
    // lo que se tocó se cierra antes de olvidar dónde iba
    cerrarRegistro();
    TOC.parar();
    tiendaCompas.setState({ suena: null });
    RJ.parar();
    M.callar();
    G.bo = 0;
    SO.olvidarRiff();
    quieta();
    quieto();
    textoDe("tocar").textContent = "Empezar";
    textoDe("posicion").textContent = "";
    if (termino !== true) enReposo();
    mapaDelSolo();
    acordeArriba();
    compasesArriba();
    progreso(-1);
    dibujarMastil();
    mostrarTablatura();
    if (S.mode == "riff") publicarRiff();
  }
  function alternar() {
    if (!TOC.corriendo) {
      empezar();
      return;
    }
    const antes = tiendaRegistro.getState().toma;
    parar();
    const { toma } = tiendaRegistro.getState();
    if (S.mode == "libre" && toma && toma != antes)
      decir(
        "¿Te gustó lo que salió?",
        `Quedó anotado: ${enNumeros(toma)}. Escuchalo y, si te gustó, guardalo.`,
      );
  }
  function quieta() {
    RO.quieta();
  }
  /* con la banda parada, qué acorde muestra el mapa */
  function quieto() {
    if (S.mode == "base") {
      sel = Math.min(sel, total() - 1);
      G.bo = sel & ~3;
      TOC.actual.b = sel & 3;
      return;
    }
    const i = [0, 1, 2, 3].findIndex((b) => idDelCompas(b) == casa());
    TOC.actual.b = i < 0 ? 0 : i;
  }
  function alPaso(s: number) {
    const grabadas = TOC.grabadas;
    const bo0 = G.bo;
    const {
      R,
      o,
      b,
      i,
      nuevaVuelta: nr,
      nuevoCompas: nb,
      p,
      antes: a0,
    } = TOC.alSonar(s);
    if (nr) {
      TOC.grabadas = [];
      G.bo = p.bo;
    }
    if (S.mode == "solo" && nr) seccionDelSolo();
    for (const x of avisosDelPaso({
      estado: S,
      R,
      o,
      nuevaVuelta: nr,
      vuelta: p,
      anterior: RO.vueltas[R - 1],
      siguiente:
        RO.vueltas[R + 1] ||
        (!RO.practicando && RO.solo && RO.solo[R + 1]) ||
        undefined,
      practicando: RO.practicando,
      grabadas,
      secciones: SEC,
      tonica: nombre(tonica()),
      acorde: ch,
      acordeAnterior: (b) => conVentana(bo0, () => ch(b)),
      nombres: NOM,
    } as Parameters<typeof avisosDelPaso>[0]))
      // la consigna va arriba del mástil; abajo quedan los comentarios
      tiendaPantalla.setState({
        consigna: {
          titulo: x.titulo,
          texto: x.texto,
          tuya: faseDe(S.mode, S.who, o)?.tuya,
        },
        titulo: "",
        texto: "",
      });
    if (nr) compasesArriba();
    if (S.mode == "base") tiendaCompas.setState({ suena: { b: indice(b), i } });
    if (nr && S.mode == "riff") publicarRiff();
    if (nr || o == 32) mostrarTablatura();
    else if (a0 !== TOC.sonando) marcarNota();
    if (nb) acordeArriba();
    if (nb || a0 !== TOC.sonando || i == 12) dibujarMastil();
    if (nb) {
      acordesTocados[s >> 4] = cifrado(b);
      acordesTocados[(s >> 4) + 1] = siguiente(b)[0];
    }
    publicarRegistro();
  }
  const decir = (titulo: string, texto: string) =>
    tiendaPantalla.setState({ titulo, texto });
  function resumen() {
    decir("Terminó el solo", resumenDelSolo(delSolo, SEC, tonica(), NOM));
  }
  function enReposo() {
    const x = textoEnReposo({
      modo: S.mode,
      seccion: SEC[RO.seccion],
      tonica: nombre(tonica()),
      cancion: { ...S.song, t: conNotas(S.song.t ?? "", S.nn) },
    });
    decir(x.titulo, x.texto);
  }

  /* ---------- acordes del compás ---------- */
  function acordeArriba() {
    const b = TOC.actual.b;
    tiendaPantalla.setState({
      acorde: cifrado(b),
      // parada (o con el acorde final), no hay nada que venga después
      despues: TOC.corriendo && TOC.fin == null ? siguiente(b)[0] : "",
      actual: b,
    });
  }
  function compasesArriba() {
    tiendaPantalla.setState(
      compases({
        total: total(),
        modo: S.mode,
        corriendo: !!TOC.corriendo,
        cifrado,
        indice,
      }),
    );
    acordeArriba();
  }
  function progreso(o: number) {
    if (tiendaPantalla.getState().progreso !== o)
      tiendaPantalla.setState({ progreso: o });
  }
  registrarAcciones({
    verSiguientes: () => {
      G.bo = G.bo + 4 >= total() ? 0 : G.bo + 4;
      TOC.actual.b = 0;
      compasesArriba();
      dibujarMastil();
      textoDe("texto").textContent =
        `Compases ${indice(0) + 1} a ${indice(3) + 1} de ${total()}.`;
    },
    tocarCompas: (b) => {
      if (S.mode == "base") {
        if (TOC.corriendo) return;
        sel = indice(b);
        quieto();
        rasguear(sel);
        editor();
        compasesArriba();
        return;
      }
      if (TOC.corriendo) return;
      TOC.actual.b = b;
      SO.arpegio(ch(b), forma(b)[1]);
      acordeArriba();
      dibujarMastil();
      textoDe("texto").textContent =
        `${cifrado(b)}: las cuerdas bajan en las notas de este acorde.`;
    },
  });

  /* ---------- tablatura ---------- */
  let TL: readonly NotaDeFrase[] = [];
  function mostrarTablatura() {
    const x = tablatura({
      modo: S.mode,
      oido: !!S.ear,
      riffSigueLosAcordes: !!S.riff?.sg,
      vePregunta: vePreg(),
      veRespuesta: veRta(),
      vuelta: RO.vueltas[TOC.actual.R] as never,
      corriendo: !!TOC.corriendo,
      marca: TOC.marca,
      sonando: TOC.sonando,
      elegida: ER.elegida,
      cifrado,
      secciones: SEC,
    });
    if (x.lista) TL = x.lista;
    tiendaTablatura.setState(x.estado);
    // el mástil de Riffs muestra lo mismo que la tablatura
    if (S.mode == "riff") dibujarMastil();
  }
  function marcarNota() {
    tiendaTablatura.setState({
      activa: TL.indexOf(TOC.sonando as unknown as NotaDeFrase),
    });
  }
  const callar = () => SO.callar();
  const tocarSola = (l: readonly NotaDeFrase[], sp: number, at?: number) =>
    SO.tocarSola(l as unknown as readonly NotaQueSuena[], sp, at);
  registrarAcciones({
    escucharFrase: (lenta) => {
      audio();
      callar();
      tocarSola(TL, 15 / (S.bpm * (lenta ? VELOCIDAD_LENTA : 1)));
    },
  });

  /* ---------- técnicas ---------- */
  // las notas de cada ejemplo están en src/motor/sonido; los textos, en la Ayuda
  registrarAcciones({
    oirTecnica: (k) => {
      if (TOC.corriendo) parar();
      SO.ejemploDeTecnica(k);
    },
  });

  /* ---------- el mástil ---------- */
  const enLaVista = (n: { f: number }) =>
    n.f >= primerTraste() && n.f <= ultimoTraste();
  /* lo que tocás (en la pantalla, con la guitarra o la página): src/motor/toques */
  const LT = new LoQueTocas({
    estado: () => S,
    tocada: TOC,
    acorde: () => ch(TOC.actual.b),
    cifrado: () => cifrado(TOC.actual.b),
    mapa: (c) => mapa(c),
    todas: TODAS_LAS_NOTAS,
    primerTraste,
    ultimoTraste,
    vale: (m, c) => G.vale(m, c),
    nombres: NOM,
    ahora,
    horaDelAudio: () => C.currentTime - (C.outputLatency || 0),
    registrarToque,
    posicion: (t) => {
      textoDe("posicion").textContent = t;
    },
    texto: (t) => {
      textoDe("texto").textContent = t;
    },
    guardar: () => guardar(),
    redibujar: () => dibujarMastil(),
    alTocarEnElSolo: (m) => delSolo.push({ m, sec: seccionActual() }),
  });
  /** En qué traste está el índice (para decir con qué dedo va cada nota). */
  let mano = 0;
  function moverLaMano(c: Acorde) {
    const trastes = mapa(c).map((n) => n.f);
    const n = LT.ultima;
    if (!n || !mano) mano = manoInicial(trastes);
    if (!n) return;
    // una frase de la página sale de una zona: la mano se para ahí
    const e = TOC.sonando as { n: NotaMastil; P?: NotaMastil[] } | null;
    const zona = e?.P && e.n.i == n.i ? manoDeZona(e.P.map((x) => x.f)) : null;
    mano =
      zona != null && dedoDe(n.f, zona) != null
        ? zona
        : moverMano(mano, n.f, trastes);
  }
  /**
   * En Riffs, el mástil compacto: las notas del riff, cada una con su función
   * sobre el acorde de su compás (si el riff sigue los acordes), y atrás el
   * mapa del tono.
   */
  function dibujarElRiff() {
    const oculta = S.ear && TOC.corriendo;
    const segunda = !!TOC.corriendo && !!TOC.marca && (TOC.marca.s & 63) >= 32;
    const sonando = TL.includes(TOC.sonando as unknown as NotaDeFrase)
      ? (TOC.sonando as unknown as NotaDeFrase)
      : null;
    // el mapa, sobre el acorde del compás de la nota elegida o el que suena
    const elegida = TOC.corriendo ? null : notaElegida();
    const c = elegida ? acordeDelCompas(elegida) : ch(TOC.actual.b);
    const escala = escalaSobre(c);
    const E = escenaDelRiff({
      notas: TL,
      mapa: TODAS_LAS_NOTAS.filter((n) => escala.has(n.m % 12)),
      acorde: c,
      candidata: candidataVigente()?.i ?? null,
      acordeDe: (e) =>
        S.riff?.sg
          ? ch((segunda ? 2 : 0) + (e.b >= 16 ? 1 : 0))
          : ch(TOC.actual.b),
      sonando: oculta ? null : sonando,
      // con la banda tocando, manda la que suena (como en la tablatura)
      elegida: TOC.corriendo ? null : ER.elegida,
      etiqueta: S.lab == "dedo" ? "traste" : S.lab,
      nombres: NOM,
    });
    tiendaMastil.setState({
      notas: E.notas,
      primerTraste: E.primerTraste,
      ultimoTraste: E.ultimoTraste,
      sugeridas: [],
      zona: E.delRiff.length ? zonaDelSolo(E.delRiff) : null,
      soloAgua: false,
    });
    tiendaTablatura.setState({
      tecnica: oculta ? "" : tecnicaDe(TOC.sonando as never, NOM),
      tecnicaClave: oculta ? "" : claveDeTecnica(TOC.sonando as never),
    });
  }
  function dibujarMastil() {
    if (S.mode == "riff") return dibujarElRiff();
    const c = ch(TOC.actual.b);
    const oculta = S.ear && TOC.corriendo;
    const sonando = TOC.sonando as { n: NotaMastil; j?: NotaMastil[] } | null;
    const a = sonando && !oculta ? sonando.n : null;
    const conElla = (!oculta && sonando?.j) || [];
    LT.verSonando(TOC.sonando, a);
    const suena = a && enLaVista(a) ? idDeNota(a) : -1;
    if (S.lab == "dedo") moverLaMano(c);
    const E = escenaDelMastil({
      acorde: c,
      siguiente:
        TOC.corriendo && TOC.actual.i >= 12 ? siguiente(TOC.actual.b)[1] : null,
      mapa: mapa(c),
      todas: TODAS_LAS_NOTAS,
      primerTraste: primerTraste(),
      suena,
      juntas: conElla.filter(enLaVista).map(idDeNota),
      tocada: LT.resaltada,
      etiqueta: S.lab,
      mano,
      nombres: NOM,
      zonaDelSolo: S.mode == "solo" ? new Set(zonaClara().map(idDeNota)) : null,
      ultima: LT.ultima,
    });
    const sugeridas =
      S.enl == "renovados" && LT.mia != null && !oculta
        ? sugerir(
            E.visibles.find((n) => n.i == LT.mia)!,
            E.visibles,
          )
        : [];
    tiendaMastil.setState({
      notas: E.notas,
      primerTraste: primerTraste(),
      ultimoTraste: ultimoTraste(),
      sugeridas,
      zona: S.mode == "solo" ? zonaDelSolo(zonaClara()) : null,
      soloAgua: S.mode == "base",
    });
    tiendaTablatura.setState({
      tecnica: oculta ? "" : tecnicaDe(TOC.sonando as never, NOM),
      tecnicaClave: oculta ? "" : claveDeTecnica(TOC.sonando as never),
    });
  }
  // tocar una nota en la pantalla suena con la guitarra grabada, sin vibrato
  function tocarNota(n: NotaMastil, mic: boolean) {
    if (!mic) {
      audio();
      if (TOC.improvisa) {
        TOC.improvisa = false;
        barra();
      }
      SO.notaDelMastil(n.m);
    }
    LT.tocar(n, mic);
    anotarTuya(n, mic);
  }
  /**
   * Anota una nota tuya, de la pantalla o de tu guitarra (`mic`, con la
   * demora del micrófono descontada; `ligada`: se oyó sin púa).
   */
  function anotarTuya(n: NotaMastil, mic: boolean, ligada = false) {
    if (GR.grabando) {
      const st = TOC.semicorcheaDe(C.currentTime - (C.outputLatency || 0), mic);
      if (st != null) {
        GR.tuya(st, n, ligada);
        publicarRegistro();
      }
    }
    // con la banda parada: si hay una toma abierta con el cursor puesto, la
    // nota se agrega ahí; si no, se anota como el resto
    if (!TOC.corriendo && S.mode == "libre") {
      if (tiendaToma.getState().cursor) agregarEnElCursor(n.s, n.f);
      else anotarSuelta(n, ligada);
    }
  }
  /** Tu guitarra estiró la última nota con un bend hasta m: también en la toma. */
  function anotarBend(m: number) {
    if (GR.grabando) {
      GR.bend(m);
      publicarRegistro();
    } else if (!TOC.corriendo && S.mode == "libre" && suelta) {
      const t = tiendaRegistro.getState().toma;
      const b = t?.id == suelta.id && doblarSuelta(t, m);
      if (b) tiendaRegistro.setState({ toma: b });
    }
  }
  /** La nota elegida del riff, con la banda parada. */
  const notaElegida = () =>
    ER.elegida == null ? undefined : TL.find((x) => x.id == ER.elegida);
  /** El acorde sobre el que se armó una nota del riff (con la banda parada). */
  const acordeDelCompas = (e: NotaDeFrase) => ch(e.b >= 16 ? 1 : 0);
  /** La que se tocó en el mástil con una nota del riff elegida. */
  let candidata: { n: NotaMastil; de: number; riff: string } | null = null;
  /** Vale mientras no cambie el riff ni la nota elegida. */
  const candidataVigente = () =>
    candidata &&
    S.mode == "riff" &&
    !TOC.corriendo &&
    candidata.de == ER.elegida &&
    candidata.riff == JSON.stringify(S.riff)
      ? candidata.n
      : null;
  /**
   * En Riffs, con la banda parada: tocar una nota del riff la elige; con una
   * elegida, tocar otra del mapa la ofrece en su lugar.
   */
  function tocarEnElRiff(n: NotaMastil) {
    const ids = TL.filter(
      (e) => !e.mu && e.id != null && e.n.s == n.s && e.n.f == n.f,
    ).map((e) => e.id!);
    if (ids.length) {
      const id = laQueSigue(ids, ER.elegida) ?? ER.elegida!;
      acciones.elegirNotaRiff(id);
      return;
    }
    tocarNota(n, false);
    const e = notaElegida();
    if (!e) return;
    candidata = { n, de: ER.elegida!, riff: JSON.stringify(S.riff) };
    publicarRiff();
    dibujarMastil();
    decir(
      `${NOM[n.m % 12]} en lugar de ${NOM[e.n.m % 12]}`,
      `${n.s}ª cuerda, ${traste(n.f)}. Escuchala y, si te gusta, reemplazala.`,
    );
  }
  tiendaMastil.setState({
    alTocar: (i) => {
      const n = TODAS_LAS_NOTAS[i];
      if (S.mode == "riff" && !TOC.corriendo) tocarEnElRiff(n);
      else tocarNota(n, false);
    },
  });
  const oirTipo = (k: Toque) => {
    audio();
    const c = ch(TOC.actual.b);
    const n = mapa(c).find((n) => n.m >= 57 && kind(n.m, c) == k) || null;
    let m = n?.m;
    if (m == null)
      for (let x = 60; x < 72; x++)
        if (escalaSobre(c).has(x % 12) && kind(x, c) == k) {
          m = x;
          break;
        }
    if (m == null) return;
    SO.ejemploDeTipo(m, c, k == "t");
    // si no hay ninguna a la vista, el ejemplo suena igual y se explica por qué
    // no se ve: no es que falte algo, es que el mapa muestra pocas notas
    textoDe("texto").textContent =
      textoDeTipo(m, c, c.n, NOM) + (n ? "" : " " + NINGUNA_A_LA_VISTA[k]);
    if (n) LT.mostrar(n);
  };
  registrarAcciones({ oirTipo });
  /**
   * La misión de la primera visita: tres notas del mapa que bajan y terminan
   * en reposo, sobre el acorde que se ve. Se resaltan mientras suenan.
   */
  const oirMision = () => {
    audio();
    const c = ch(TOC.actual.b);
    const notas = mapa(c)
      .filter(enLaVista)
      .sort((a, b) => a.m - b.m || a.f - b.f);
    const alturas = [...new Set(notas.map((n) => n.m))];
    // el reposo más grave desde el que entren dos notas arriba
    const i = alturas.findIndex(
      (m, j) => m >= 52 && kind(m, c) == "r" && j + 2 < alturas.length,
    );
    if (i < 0) return;
    const frase = [alturas[i + 2], alturas[i + 1], alturas[i]];
    const tiempos = SO.ejemploDeFrase(frase, c);
    // cada nota en el lugar del mástil más cercano a la anterior
    let antes: NotaMastil | null = null;
    frase.forEach((m, j) => {
      const op = notas.filter((n) => n.m == m);
      const n: NotaMastil = antes
        ? op.reduce((a, b) =>
            Math.abs(b.f - antes!.f) < Math.abs(a.f - antes!.f) ? b : a,
          )
        : op[0];
      antes = n;
      setTimeout(() => LT.mostrar(n), tiempos[j] * 1000);
    });
    decir(
      "Así suena",
      `${frase.map((m) => nombre(m)).join(", ")}: tres notas que bajan y terminan en ${nombre(frase[2])}, reposo sobre ${cifrado(TOC.actual.b)}. Ahora probá la tuya.`,
    );
  };
  registrarAcciones({ oirMision });

  /* ---------- entrada de la guitarra: src/motor/oido ---------- */
  const PUEDE = puedeUsarMicrofono();
  const reloj = () => performance.now() / 1000;
  const OI = new OidoDeLaApp({
    puede: PUEDE,
    estado: () => S,
    audio: () => {
      audio();
      return C;
    },
    reloj,
    tapada: () => tapaLaGuitarra(TOC, S),
    paginaSuena: () => !!TOC.sonando,
    mudo: () => muda(),
    hayNotaAnterior: () => !!LT.ultima,
    alNota: (e) => {
      const n = LT.oir(e.m);
      if (n) anotarTuya(n, true, e.leg);
    },
    alBend: (e) => {
      LT.oirBend(e.m);
      anotarBend(e.m);
    },
    oyo: (m) =>
      tiendaMicrofono.setState((x) => ({
        ultima: nombre(m),
        oidas: x.oidas + 1,
      })),
    senalBaja: (baja) => tiendaMicrofono.setState({ baja }),
    alVibrato: () => {
      if (!String(textoDe("posicion").textContent).includes("vibrato"))
        textoDe("posicion").textContent += ", vibrato";
    },
    mostrar: (x) => tiendaMicrofono.setState(x),
    nivel: (nivel) => tiendaMicrofono.setState({ nivel }),
    dispositivos: (dispositivos, actual) =>
      tiendaMicrofono.setState({ dispositivos, actual }),
    olvidarDispositivo: () => {
      S.dev = "";
    },
    panelDeGuitarra: () => tiendaPantalla.getState().panel == "ps1",
    afinadorAbierto: () => tiendaPantalla.getState().panel == "pt1",
    abrirAjustes: () => {
      S.aj = "guitarra";
      guardar();
      abrirPanel("ps1");
    },
    afinador,
    pararBanda: () => {
      if (TOC.corriendo) parar();
    },
  });
  tiendaMicrofono.setState({ puede: PUEDE });
  registrarAcciones({ alternarMicrofono: () => OI.alternar() });
  const reabrir = () => {
    guardar();
    void OI.reabrir();
  };
  OI.mostrar();
  registrarAcciones({ afinadorOyendo: () => OI.afinando });

  /* ---------- mapa del solo (lo dibuja React: src/components/solo) ---------- */
  function mapaDelSolo() {
    if (S.mode != "solo") return;
    tiendaSolo.setState({ progreso: -1 });
    seccionDelSolo();
  }
  function seccionDelSolo() {
    tiendaSolo.setState({
      seccion: seccionActual(),
      elegida: RO.seccion,
      practicando: RO.practicando,
    });
  }
  function progresoDelSolo(r: number) {
    tiendaSolo.setState({ progreso: r });
  }
  registrarAcciones({
    elegirSeccion: (i) => {
      if (TOC.corriendo && !RO.practicando) return;
      const corria = TOC.corriendo;
      if (corria) parar();
      RO.seccion = i;
      quieta();
      enReposo();
      compasesArriba();
      mostrarTablatura();
      dibujarMastil();
      mapaDelSolo();
      if (corria) empezar();
    },
    practicarSeccion: () => {
      const c = seccionActual();
      const corria = TOC.corriendo;
      if (corria) parar();
      RO.practicando = !RO.practicando;
      RO.seccion = c;
      quieta();
      enReposo();
      compasesArriba();
      mostrarTablatura();
      dibujarMastil();
      mapaDelSolo();
      // entrar al bucle lo hace sonar (el botón lo anuncia con ▶); salir
      // vuelve al solo entero y sigue sonando solo si ya sonaba
      if (RO.practicando || corria) empezar();
    },
  });

  /* ---------- la canción (los datos y el editor los dibuja React) ---------- */
  const rasguear = (i: number) => SO.rasguear(i);
  const ER = new EditorDeRiff(() => S);
  const nombreDelTono = () => `${NOM[S.song.k.r]} ${MODOS[S.song.k.mo].n}`;
  function cancionArriba() {
    textoDe("cancion").textContent = `${S.song.n}, en ${nombreDelTono()}`;
  }
  /* deshacer: cada cambio de la canción se recuerda antes de hacerlo */
  const HC = new HistorialDeCanciones();
  let esperaDeshacer: ReturnType<typeof setTimeout> | undefined;
  /** Cuánto queda el botón Deshacer al lado del texto. */
  const OFERTA = 20e3;
  function ofrecer(deshacer: "cancion" | "riff" | null) {
    clearTimeout(esperaDeshacer);
    tiendaPantalla.setState({ deshacer });
    if (deshacer) esperaDeshacer = setTimeout(() => ofrecer(null), OFERTA);
  }
  function recordar(antes: EstadoZapada = S, seguido?: string) {
    HC.recordar(antes, seguido);
    tiendaPantalla.setState({ hayCambios: true });
    // lo que se ofrecía deshacer ya no es lo último
    if (tiendaPantalla.getState().deshacer == "cancion") ofrecer(null);
  }
  registrarAcciones({
    deshacerCancion: () => {
      if (!HC.volver(S)) return;
      ofrecer(null);
      tiendaPantalla.setState({ hayCambios: HC.hay });
      G.bo = 0;
      sel = Math.min(sel, total() - 1);
      SO.olvidarRiff();
      guardar();
      sincronizar();
      rehacer();
      textoDe("texto").textContent =
        `Se deshizo el último cambio. La canción es ${S.song.n}.`;
    },
  });
  function poner(s: Tema) {
    abrir(S, s);
    sel = 0;
    G.bo = 0;
    guardar();
    sincronizar();
    rehacer();
  }
  registrarAcciones({
    // con la banda andando, la canción cambia en el acto y la banda sigue
    // con la nueva desde el primer compás (rehacer)
    elegirTema: (v) => {
      const s = temaDe(v, S.mis);
      if (!s) return;
      const { id, n } = S.song;
      recordar();
      poner(s);
      if (id) return;
      ofrecer("cancion");
      textoDe("texto").textContent =
        `${n} quedó sin guardar. Con Deshacer la recuperás.`;
    },
    nuevaCancion: () => {
      const { id, n } = S.song;
      recordar();
      poner(cancionNueva(S.song));
      ofrecer("cancion");
      textoDe("texto").textContent = id
        ? "Escribí los acordes de tu canción. Con Deshacer volvés a la de antes."
        : `${n} quedó sin guardar. Con Deshacer la recuperás.`;
    },
    escucharTema: (v) => {
      const s = temaDe(v, S.mis);
      if (!s || TOC.corriendo) return;
      const trastes = formasDeLaCancion(s, S.nn)
        .slice(0, 4)
        .map((f) => f[1]);
      SO.adelanto(
        trastes,
        s.bpm,
        S.snd == "auto" ? (GENEROS[s.g].snd as SonidoGuitarra) : S.snd,
      );
    },
  });
  function cambio(f: (s: Tema) => void) {
    recordar();
    f(S.song);
    sel = Math.min(sel, S.song.c.length - 1);
    guardar();
    rehacer();
  }
  registrarAcciones({
    cambiarAcordes: (c) => cambio((s) => cambiarAcordes(s, c)),
    cambiarTono: (v) => cambio((s) => cambiarTono(s, v)),
    cambiarEscala: (mo) => cambio((s) => cambiarEscala(s, mo)),
    transponer: (d) => cambio((s) => transponer(s, d)),
    cambiarGenero: (g) => {
      recordar();
      cambiarGenero(S, g);
      guardar();
      sincronizar();
      rehacer();
    },
    guardarCancion: (nombre) => {
      const pisa = pisaA(S, nombre);
      recordar();
      const n = guardarCancion(S, nombre);
      guardar();
      editor();
      enReposo();
      if (pisa) ofrecer("cancion");
      textoDe("texto").textContent = pisa
        ? `Reemplazaste “${n}”. Con Deshacer vuelve la de antes.`
        : `Guardada en este navegador como “${n}”.`;
    },
    borrarCancion: () => {
      recordar();
      borrarCancion(S);
      guardar();
      editor();
      ofrecer("cancion");
      textoDe("texto").textContent =
        "Se borró de tus canciones. Sigue abierta por si querés guardarla de nuevo.";
    },
  });
  // desde Mis creaciones (src/estado/manejar), sin que haga falta abrirla
  registrarAcciones({
    quitarCancion: (i) => {
      if (!S.mis[i]) return () => {};
      recordar();
      const paso = HC.ultimo;
      const q = quitarPropia(S, i);
      guardar();
      editor();
      return () => {
        // si ya volvió con el Deshacer del editor, no se repite
        if (!HC.reponer(paso, q)) return;
        reponerPropia(S, q);
        tiendaPantalla.setState({ hayCambios: HC.hay });
        guardar();
        editor();
      };
    },
    renombrarCancion: (i, nombre) => {
      if (!S.mis[i] || !nombre.trim()) return;
      recordar();
      renombrarPropia(S, i, nombre);
      guardar();
      editor();
    },
  });
  /* compás por compás y la mano derecha (src/components/cancion/EditorCompases) */
  function editor() {
    cancionArriba();
    tiendaCompas.setState({ sel });
  }
  registrarAcciones({
    elegirCompas: (b) => {
      sel = b;
      if (!TOC.corriendo) quieto();
      rasguear(sel);
      editor();
      if (!TOC.corriendo) compasesArriba();
    },
    elegirVersion: (v) => {
      recordar();
      S.song.v[sel] = v;
      rasguear(sel);
      guardar();
      editor();
      compasesArriba();
    },
    cambiarAcordeCompas: (id) => {
      cambio((s) => ponerAcorde(s, sel, id, formasDe));
      rasguear(sel);
    },
    agregarCompas: () => {
      if (total() >= MAX_COMPASES) return;
      cambio((s) => agregarCompas(s, sel));
      sel++;
      quieto();
      editor();
      compasesArriba();
    },
    quitarCompas: () => {
      if (total() < 2) return;
      cambio((s) => quitarCompas(s, sel));
    },
    cambiarPatron: (p, i) => {
      recordar();
      S.song.p = p;
      guardar();
      if (i != null && !TOC.corriendo) {
        audio();
        conVentana(sel, () => SO.golpeDeMano(0, i, C.currentTime + 0.02, 0.12));
      }
    },
  });
  const sorpresa = () => {
    cambio((s) => sorprender(s, azar));
    ofrecer("cancion");
    textoDe("texto").textContent =
      "Cuatro acordes nuevos. Con Deshacer vuelven los de antes.";
  };
  const alZapar = () => {
    if (S.mode == "riff") {
      recordar();
      S.song.rf = JSON.parse(JSON.stringify(S.riff));
    }
    S.mode = "libre";
    const corria = TOC.corriendo;
    if (corria) parar();
    guardar();
    rehacer();
    if (!TOC.corriendo) empezar();
    scrollTo({ top: 0 });
  };
  registrarAcciones({
    sacarRiff: () => {
      recordar();
      S.song.rf = null;
      SO.olvidarRiff();
      guardar();
      cancionArriba();
    },
  });

  /* ---------- riffs (el editor lo dibuja React: src/components/riff) ---------- */
  S.riff ??= nuevoRiff(G);
  function cambiarRiff(f: (r: Riff) => void, conservar: boolean) {
    ER.cambiar(f, conservar);
    guardar();
    verRiff(true);
  }
  function verRiff(suena: boolean) {
    if (TOC.corriendo) {
      publicarRiff();
      SO.olvidarRiff();
      for (const R of [TOC.actual.R, TOC.actual.R + 1])
        if (RO.vueltas[R]) RO.vueltas[R] = RO.vueltaDeRiff(RO.vueltas[R].bo);
      mostrarTablatura();
      textoDe("texto").textContent = "Cambia sobre la marcha.";
    } else {
      quieta();
      publicarRiff();
      mostrarTablatura();
      if (suena) {
        callar();
        audio();
        tocarSola(TL, 15 / S.bpm);
      }
    }
  }
  function publicarRiff() {
    const e =
      ER.elegida != null &&
      (RO.vueltas[-1]?.call as NotaDeFrase[] | undefined)?.find(
        (x) => x.id == ER.elegida,
      );
    tiendaRiff.setState({
      corriendo: !!TOC.corriendo,
      candidata: candidataVigente() && NOM[candidata!.n.m % 12],
      hayAnterior: ER.hayAnterior,
      sugerido: ER.nombreLibre(),
      nota: notaDelRiff(
        (e || null) as Parameters<typeof notaDelRiff>[0],
        !!TOC.corriendo,
        NOM,
      ),
    });
  }
  registrarAcciones({
    cambiarRiff: (k, v) =>
      cambiarRiff(
        (f) => {
          (f as unknown as Record<string, unknown>)[k] = v;
        },
        k == "q" || k == "sg",
      ),
    otroRitmo: () =>
      cambiarRiff((f) => {
        f.a = semilla(G);
      }, false),
    otroDibujo: () =>
      cambiarRiff((f) => {
        f.b = semilla(G);
      }, false),
    volverRiff: () => {
      if (ER.volver()) {
        guardar();
        verRiff(true);
      }
    },
    elegirNotaRiff: (id) => {
      if (TOC.corriendo || S.mode != "riff") return;
      ER.elegir(id);
      mostrarTablatura();
      publicarRiff();
      if (ER.elegida != null) {
        audio();
        callar();
        const k = TL.findIndex((x) => x.id == ER.elegida);
        SO.notaDelRiff(
          TL.map((x) => ({
            ...x,
            t: "",
            mu: 0,
          })) as unknown as readonly NotaQueSuena[],
          k,
          C.currentTime + 0.02,
          15 / S.bpm,
        );
        const n = TL[k].n;
        decir(
          `Nota ${k + 1} del riff: ${NOM[n.m % 12]}`,
          "Tocá otra nota del mástil para ponerla en su lugar.",
        );
      } else enReposo();
    },
    reemplazarNotaRiff: () => {
      const n = candidataVigente();
      const e = notaElegida();
      if (!n || !e || !S.riff) return;
      const [raiz] = raizDelRiff(G, S.riff, acordeDelCompas(e));
      ER.reemplazarNota(n.m - raiz, n.s);
      guardar();
      verRiff(true);
      decir(
        "Nota cambiada",
        "Con Deshacer, junto a la tablatura, vuelve la de antes.",
      );
    },
    moverNotaRiff: (p) => {
      if (ER.elegida != null) {
        ER.moverNota(p);
        guardar();
        verRiff(true);
      }
    },
    silenciarNotaRiff: () => {
      if (ER.elegida != null) {
        ER.silenciarNota();
        guardar();
        verRiff(true);
      }
    },
    guardarRiff: (nombre) => {
      const n = ER.guardar(nombre, S.song.n);
      guardar();
      publicarRiff();
      textoDe("texto").textContent = `Guardado en este navegador como ${n}.`;
    },
    elegirRiffGuardado: (i) => {
      if (ER.abrirGuardado(i)) {
        guardar();
        verRiff(true);
      }
    },
    borrarRiffGuardado: () => {
      ER.borrarGuardado();
      guardar();
      publicarRiff();
      ofrecer("riff");
      textoDe("texto").textContent =
        "Se borró de los guardados. Con Deshacer vuelve.";
    },
    deshacerBorradoDeRiff: () => {
      ofrecer(null);
      if (!ER.deshacerBorrado()) return;
      guardar();
      publicarRiff();
      textoDe("texto").textContent = "El riff volvió a los guardados.";
    },
  });

  /* ---------- frases favoritas: src/estado/frases ---------- */
  registrarAcciones({
    guardarFrase: () => {
      if (S.mode != "preg") return;
      const notas = notasDeFrase(RO.base ?? RO.nuevaBase());
      const ya = S.frs.find((f) => mismaFrase(f.notas, notas));
      if (ya) {
        decir("Ya estaba", `Esta frase ya está guardada como ${ya.n}.`);
        return;
      }
      if (S.frs.length >= MAX_FRASES) {
        decir(
          "No hay más lugar",
          `Entran ${MAX_FRASES} frases. Borrá alguna desde Mis creaciones.`,
        );
        return;
      }
      const n = nombreDeFrase(S.frs, S.song.n);
      S.frs = [
        {
          id: nuevoId(),
          n,
          creada: Date.now(),
          cancion: copia(),
          bpm: S.bpm,
          notas,
        },
        ...S.frs,
      ];
      guardar();
      decir("Frase guardada", `${n}. La encontrás en Mis creaciones.`);
    },
    abrirFrase: (id) => {
      const f = S.frs.find((x) => x.id == id);
      if (!f) return;
      if (TOC.corriendo) parar();
      // las notas están en el tono de su canción: si era otra, vuelve esa
      const otra =
        S.song.n != f.cancion.n ||
        S.song.c.join(" ") != f.cancion.c.join(" ") ||
        S.song.k.r != f.cancion.k.r;
      if (otra) {
        recordar();
        abrir(S, f.cancion);
        sel = 0;
        G.bo = 0;
        ofrecer("cancion");
      }
      S.bpm = f.bpm;
      S.mode = "preg";
      guardar();
      sincronizar();
      rehacer();
      RO.base = eventosDeFrase(f);
      RO.fase = 0;
      RO.repetir = true;
      barra();
      callar();
      quieta();
      compasesArriba();
      mostrarTablatura();
      dibujarMastil();
      decir(
        f.n,
        otra
          ? "Volvió su canción (con Deshacer, la de antes). Se repite hasta que apagues Repetir esta frase."
          : "Se repite hasta que apagues Repetir esta frase. Escuchala y dale a Empezar.",
      );
      audio();
      tocarSola(TL, 15 / S.bpm);
    },
  });

  /* ---------- controles ---------- */
  function barra() {
    cancionArriba();
    document.body.dataset.m = S.mode;
    tiendaPantalla.setState(
      botones({
        modo: S.mode,
        who: S.who,
        call: !!S.call,
        improvisa: !!TOC.improvisa,
        demo: !!S.demo,
        repetir: !!RO.repetir,
      }),
    );
  }
  /** Al cambiar de canción, modo o zona: todo de nuevo. */
  function rehacer() {
    const corria = TOC.corriendo;
    actualizarNotas();
    RO.base = null;
    RO.solo = null;
    LT.olvidar();
    ER.elegida = null;
    parar();
    barra();
    if (S.mode == "base") editor();
    if (S.mode == "riff") publicarRiff();
    if (corria) empezar();
    dibujarMastil();
    compasesArriba();
    mapaDelSolo();
    if (!TOC.corriendo) mostrarTablatura();
  }
  // subir de nivel (ajuste 'up'): la barra de React lo ve en la tienda
  function ponerDificultad(d: number) {
    S.dif = limitar(d, 1, 10);
    const v = NIVELES_DIFICULTAD[S.dif - 1];
    S.df = { n: v[0], f: v[1], j: v[2], t: v[3] };
    guardar();
  }
  function dificultadNueva() {
    guardar();
    RO.repetir = false;
    RO.solo = null;
    if (TOC.corriendo) {
      if (S.mode == "solo") componer();
      else RO.forzar = true;
      textoDe("texto").textContent = "Cambia en la próxima vuelta.";
    } else {
      callar();
      RO.base = null;
      quieta();
      compasesArriba();
      mostrarTablatura();
      dibujarMastil();
    }
    barra();
  }
  const alDemo = () => {
    if (S.mode == "libre") {
      TOC.improvisa = !TOC.improvisa;
      IM.despertar();
      barra();
      if (TOC.improvisa && !TOC.corriendo) empezar();
      return;
    }
    if (S.mode == "riff") {
      S.call = S.call ? 0 : 1;
      guardar();
      barra();
      textoDe("texto").textContent = S.call
        ? "La banda te deja el lugar: el riff lo tocás vos."
        : "El riff vuelve a sonar.";
      if (!TOC.corriendo) empezar();
      return;
    }
    S.demo = !S.demo;
    guardar();
    barra();
    compasesArriba();
    mostrarTablatura();
  };
  const alOtra = () => {
    if (S.mode == "solo") {
      RO.solo = null;
      if (TOC.corriendo) {
        parar();
        empezar();
      } else {
        callar();
        quieta();
        compasesArriba();
        mostrarTablatura();
        dibujarMastil();
      }
      return;
    }
    if (S.mode == "base") {
      sorpresa();
      if (!TOC.corriendo) empezar();
      return;
    }
    if (S.mode == "riff") {
      cambiarRiff((f) => Object.assign(f, nuevoRiff(G)), false);
      return;
    }
    // en Libre, parada, no suena nada: se elige la consigna con la que va a
    // arrancar y se muestra, para leerla antes de darle a Empezar
    if (S.mode == "libre" && !TOC.corriendo) {
      const [titulo, texto] = RO.pedirConsigna();
      decir(titulo, `${texto} Arranca cuando le des a Empezar.`);
      return;
    }
    RO.forzar = true;
    RO.repetir = false;
    barra();
    if (!TOC.corriendo) {
      // en Frases, parada: otra frase, y se escucha sola (sin la banda)
      RO.forzar = false;
      callar();
      RO.nuevaBase();
      quieta();
      compasesArriba();
      mostrarTablatura();
      dibujarMastil();
      audio();
      tocarSola(TL, 15 / S.bpm);
    } else textoDe("texto").textContent = "Cambia en la próxima vuelta.";
  };
  /* ---------- lo que se va tocando: se anota siempre y se guarda después ---------- */
  /** Cuántos compases de lo último se publican (lo que entra en la pantalla). */
  const COMPASES_A_LA_VISTA = 10;
  const copia = () => JSON.parse(JSON.stringify(S.song)) as Tema;
  /** Empieza a anotar, si en este modo tocás vos (o la página improvisa). */
  function abrirRegistro(st: number) {
    const libre = S.mode == "libre";
    if (!libre && !(S.mode == "solo" && S.who == "yo")) return;
    alGrabar = {
      cancion: copia(),
      bpm: S.bpm,
      clic: !!S.clic,
      guardable: libre,
    };
    GR.empezar(st);
    tiendaRegistro.setState({ ahora: 0 });
    publicarRegistro();
  }
  function publicarRegistro() {
    if (!GR.grabando) return;
    const st = TOC.marca
      ? TOC.marca.s
      : GR.inicio < 0
        ? Math.floor(
            TOC.semicorcheaDe(C.currentTime - (C.outputLatency || 0), false) ??
              -1,
          )
        : -1;
    const paso = Math.max(-1, st - GR.inicio);
    const base = Math.max(0, (paso >> 4) - COMPASES_A_LA_VISTA);
    tiendaRegistro.setState({
      vivo: {
        base,
        notas: GR.mirar(st + 1, base * 16),
        // el compás de la cuenta va con el último acorde de la canción
        acordes:
          GR.inicio < 0
            ? [formaDelCompas(total() - 1)[0], ...acordesTocados]
            : acordesTocados.slice(GR.inicio >> 4),
        paso,
        cuantas: GR.cuantas,
        guardable: !!alGrabar?.guardable,
      },
    });
  }
  /** Deja de anotar. Devuelve lo que quedó, o null si no se tocó nada. */
  function terminarRegistro(): Toma | null {
    const r = GR.terminar(TOC.marca ? TOC.marca.s + 1 : TOC.st);
    const x = alGrabar;
    alGrabar = null;
    tiendaRegistro.setState({ vivo: null });
    if (!r || !x?.guardable) return null;
    return {
      ...tomaVacia({
        id: nuevoId(),
        n: x.cancion.n,
        creada: Date.now(),
        bpm: x.bpm,
        acomp: x.clic ? "clic" : "banda",
        cancion: x.cancion,
        // en Libre la banda recorre la canción en orden desde el primer compás
        // (la cuenta de entrada, si tocaste ahí, es el compás de antes)
        desde: md(r.compas, x.cancion.c.length),
        compases: r.compases,
      }),
      notas: r.notas,
    };
  }
  /** Al parar (o si ya no entra más): lo tocado queda a mano, sin guardar. */
  function cerrarRegistro() {
    if (!GR.grabando) return;
    const t = terminarRegistro();
    if (t) dejarRegistro(t);
  }
  /**
   * Una nota tocada con la banda parada. Se suma a lo último que se tocó, con
   * el tiempo que pasó desde la anterior; si la canción cambió, empieza otra.
   */
  function anotarSuelta(n: NotaMastil, ligada = false) {
    const t = ahora();
    const ultima = tiendaRegistro.getState().toma;
    const misma =
      ultima &&
      ultima.cancion.c.join() == S.song.c.join() &&
      ultima.cancion.k.r == S.song.k.r &&
      ultima.cancion.k.mo == S.song.k.mo;
    const hueco =
      misma && suelta?.id == ultima.id
        ? (t - suelta.t) / (15 / ultima.bpm)
        : null;
    let nueva = misma ? sumarSuelta(ultima, n, hueco, ligada) : null;
    if (nueva) tiendaRegistro.setState({ toma: nueva });
    else {
      nueva = sumarSuelta(
        tomaVacia({
          id: nuevoId(),
          n: S.song.n,
          creada: Date.now(),
          bpm: S.bpm,
          acomp: "clic",
          cancion: copia(),
          desde: indice(TOC.actual.b),
        }),
        n,
        null,
      )!;
      dejarRegistro(nueva);
    }
    suelta = { id: nueva.id, t };
  }
  function guardarRegistro(id?: string) {
    // se avisa antes de cortar, para no perder lo que se tocó
    if (!hayLugar()) {
      decir(
        "No hay lugar para otra toma",
        `Ya tenés ${MAX_TOMAS} tomas guardadas. Borrá alguna y volvé a guardar: lo que tocaste sigue ahí.`,
      );
      return;
    }
    let t: Toma | null | undefined;
    if (id != null) t = registrada(id);
    else if (GR.grabando) {
      if (!alGrabar?.guardable) return;
      // con la banda sonando se guarda hasta acá y se sigue anotando
      t = terminarRegistro();
      abrirRegistro(TOC.marca ? TOC.marca.s : 0);
    } else t = tiendaRegistro.getState().toma;
    if (!t) {
      decir(
        "Todavía no hay nada para guardar",
        "Tocá notas en el mástil o dejá que improvise la página: se va anotando solo.",
      );
      return;
    }
    const n = nombreNuevo(t.cancion.n);
    guardarToma({ ...t, n, creada: Date.now() });
    olvidarRegistro(t.id);
    // un rato, el botón Tomas lleva directo a la que se acaba de guardar
    clearTimeout(esperaRecien);
    tiendaPantalla.setState({ recien: t.id });
    esperaRecien = setTimeout(
      () => tiendaPantalla.setState({ recien: null }),
      OFERTA,
    );
    if (tiendaTomas.getState().sinGuardar)
      decir(
        "La toma no se pudo guardar",
        `${n} está en la lista, pero el navegador no tiene más lugar: si cerrás la página se pierde. Borrá alguna toma y se guarda sola.`,
      );
    else
      decir("Toma guardada", `${n}: ${enNumeros(t)}. Para verla, tocá Tomas.`);
  }
  let esperaRecien: ReturnType<typeof setTimeout> | undefined;

  /* ---------- tomas: escucharlas ---------- */
  function escucharToma(id: string, lenta: boolean) {
    const t = tomaGuardada(id) ?? registrada(id);
    if (!t) return;
    audio();
    if (TOC.corriendo) parar();
    pararToma();
    formasDeLaToma = formasDeLaCancion(t.cancion, S.nn).map((v) => v[1]);
    RP.empezar(t);
    const bpm = t.bpm * (lenta ? VELOCIDAD_LENTA : 1);
    M.tempo(bpm);
    tiendaToma.setState({ suena: id, lenta, donde: null });
    RJ.iniciar({
      bpm,
      cuenta: 0,
      alContar: () => {},
      alPaso: (nt) => RP.programar(nt, 15 / bpm),
    });
    requestAnimationFrame(cuadroToma);
  }
  function pararToma() {
    if (!RP.toma) return;
    RP.parar();
    RJ.parar();
    callar();
    sincronizar();
    tiendaToma.setState({ suena: null, donde: null });
  }
  function cuadroToma() {
    if (!RP.toma) return;
    const now = C.currentTime - (C.outputLatency || 0);
    if (RP.terminada(now)) {
      pararToma();
      return;
    }
    const k = RP.donde(now);
    if (tiendaToma.getState().donde !== k) tiendaToma.setState({ donde: k });
    requestAnimationFrame(cuadroToma);
  }
  // si se borra la que suena, se corta; si se edita, suena la versión nueva
  tiendaTomas.subscribe(({ lista }) => {
    if (!RP.toma) return;
    const id = RP.toma.id;
    const t = lista.find((x) => x.id == id) ?? registrada(id);
    if (!t) pararToma();
    else if (t != RP.toma) RP.cambiar(t);
  });

  registrarAcciones({
    guardarRegistro,
    descartarRegistro: (id) => {
      if (RP.toma?.id == id) pararToma();
      olvidarRegistro(id);
    },
    escucharToma,
    pararToma,
    tocar: alternar,
    reintentarAudio: () => {
      void C?.resume();
      if (TOC.corriendo) parar();
      empezar();
    },
    demo: alDemo,
    otra: alOtra,
    repetir: () => {
      RO.repetir = !RO.repetir;
      barra();
    },
    zapar: alZapar,
  });
  marcarConPuntero(document);
  addEventListener("keydown", (e) => {
    // un botón enfocado con el mouse o el dedo no se queda con la barra
    // espaciadora; al que se llegó con Tab, sí (ver espacioDeLaBanda). Una
    // nota del riff o una parte del solo con el foco la usan para elegirse:
    // ya la tomaron (defaultPrevented)
    if (
      e.key == " " &&
      !e.defaultPrevented &&
      e.target instanceof Element &&
      espacioDeLaBanda(e.target)
    ) {
      e.preventDefault();
      if (e.repeat) return;
      // con una toma sonando, la barra espaciadora la corta
      if (RP.toma) pararToma();
      else alternar();
    }
  });
  registrarAcciones({
    cambiarCancion: () => abrirPanel("pc1"),
    oirCuerda: (m) => SO.cuerdaAlAire(m, !PUEDE),
  });
  // el Afinador escucha mientras su panel está abierto
  {
    let antes: string | null = null;
    tiendaPantalla.subscribe(({ panel }) => {
      if (panel === antes) return;
      const era = antes == "pt1";
      antes = panel;
      if (era != (panel == "pt1")) void OI.afinador(!era);
    });
  }

  /* ---------- ajustes que cambian desde React (src/components/ajustes) ---------- */
  /* React cambia el estado; acá se hace lo que hacía cada control */
  let esperaDificultad: ReturnType<typeof setTimeout> | undefined;
  tiendaZapada.subscribe((n, v) => {
    if (eco) return;
    const N = n as unknown as Record<string, unknown>;
    const V = v as unknown as Record<string, unknown>;
    const c = Object.keys(n).filter(
      (k) => JSON.stringify(N[k]) !== JSON.stringify(V[k]),
    );
    if (!c.length) return;
    const h = (k: string) => c.includes(k);
    if (h("zona") && !todasLasZonas() && !zonasALaVista()) {
      S.ran = "todo";
      guardar();
    }
    if (h("ran") && !todasLasZonas() && !zonasALaVista()) {
      const vis = zonasElegidas(S.zona)!.filter((z) =>
        G.zonasVisibles().includes(z),
      );
      S.zona = textoDeZonas(vis);
      guardar();
    }
    if (h("bpm")) {
      // v todavía tiene la canción como estaba: el tempo se copia recién acá
      recordar(v, "tempo");
      S.song.bpm = S.bpm;
      sincronizar();
      guardar();
    }
    if (h("vol")) volumenes();
    if (h("snd")) {
      audio();
      if (!TOC.corriendo) {
        if (S.mode == "riff") verRiff(true);
        else rasguear(0);
      }
    }
    if (h("tec")) {
      RO.solo = null;
      if (TOC.corriendo) RO.forzar = true;
      else {
        RO.base = null;
        quieta();
        compasesArriba();
        mostrarTablatura();
      }
    }
    /* la dificultad se aplica cuando se deja de mover el deslizador */
    if (h("dif") || h("df")) {
      clearTimeout(esperaDificultad);
      esperaDificultad = setTimeout(dificultadNueva, 300);
    }
    if (h("parl") || h("dev")) reabrir();
    // otros nombres de notas: se vuelve a escribir todo lo que los muestra
    if (h("nn")) {
      ponerNombres(S.song.k);
      formas = {};
      barra();
      compasesArriba();
      mostrarTablatura();
      mapaDelSolo();
      if (S.mode == "base") editor();
      if (S.mode == "riff") publicarRiff();
      if (!TOC.corriendo) enReposo();
      dibujarMastil();
    }
    // lo que se va tocando se guarda con el último tempo y acompañamiento
    if (alGrabar && h("bpm")) alGrabar.bpm = S.bpm;
    if (alGrabar && h("clic")) alGrabar.clic = !!S.clic;
    if (h("who")) {
      cerrarRegistro();
      if (TOC.corriendo) abrirRegistro(TOC.marca ? TOC.marca.s : 0);
      barra();
      TOC.sonando = null;
      compasesArriba();
      mostrarTablatura();
      dibujarMastil();
    }
    if (h("mode") && S.mode != "libre") pararToma();
    if (h("mode") || h("len") || h("ran") || h("zona") || h("lvl")) rehacer();
    else if (h("left") || h("ear")) {
      dibujarMastil();
      compasesArriba();
      mostrarTablatura();
    } else if (h("lab") || h("enl")) dibujarMastil();
  });

  /* ---------- al arrancar ---------- */
  actualizarNotas();
  barra();
  quieta();
  quieto();
  enReposo();
  dibujarMastil();
  compasesArriba();
  mostrarTablatura();
  mapaDelSolo();
  if (S.mode == "base") editor();
  if (S.mode == "riff") publicarRiff();
  // al cambiar el tamaño del mástil, se dibuja de nuevo
  const sc = document.getElementById("sc");
  if (sc) {
    let medida = "";
    new ResizeObserver(() => {
      const w = sc.clientWidth + "x" + sc.clientHeight;
      if (w != medida) {
        medida = w;
        dibujarMastil();
        compasesArriba();
        mostrarTablatura();
        mapaDelSolo();
      }
    }).observe(sc);
  }
}
