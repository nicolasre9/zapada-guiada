"use client";

/*
 * El bloque fijo de abajo, siempre a la vista: lo que dice la página, una
 * fila de tablatura (en Libre, Frases y Solo) y los botones. En Frases y en
 * Solo la fila muestra la frase de la página; en Libre (y en Solo cuando
 * tocás vos), lo que se va tocando. Mientras suena la banda la fila se corre
 * sola y lo viejo se desvanece a la izquierda; con la banda parada se
 * desplaza entera con el dedo o la rueda.
 */
import {
  ChevronDown,
  ListMusic,
  Maximize2,
  PanelBottom,
  Play,
  Replace,
  Save,
  Square,
  Star,
  Undo2,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";

import { LineaSolo } from "@/components/solo/LineaSolo";
import { Pentagrama, TecnicaQueSuena } from "@/components/tablatura/Tablatura";
import {
  ALTO_RENGLON,
  dibujarToma,
  lineaDe,
  xDelCompas,
  xEnFila,
} from "@/components/toma/dibujo";
import { NotasDelRenglon, Pauta, RAYA } from "@/components/toma/Renglon";
import { Button } from "@/components/ui/button";
import { formasDeLaCancion, type Toma } from "@/core";
import { tiendaPantalla, usePantalla, verTomas } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import {
  hayParaGuardar,
  tiendaRegistro,
  useRegistro,
  type EnVivo,
} from "@/estado/registro";
import { useRiff } from "@/estado/riff";
import { useTablatura } from "@/estado/tablatura";
import { useToma } from "@/estado/toma";
import { useTomas } from "@/estado/tomas";
import { cambiar, useZapada, type Modo } from "@/estado/zapada";
import { useMedia } from "@/lib/pantalla";
import { cn } from "@/lib/utils";

import { Barra, COMPACTA } from "./Barra";

/**
 * El alto de la fila: siempre el mismo, con barra para desplazarla o sin ella,
 * y también vacía. Si se plegara mientras no hay nada anotado, al empezar a
 * anotar el bloque crecería y el mástil saltaría justo cuando vas a tocar.
 */
const FILA = "h-[160px]";

/** ¿Este modo tiene la tablatura en el bloque de abajo? */
export const conFila = (modo: Modo) =>
  modo == "libre" || modo == "preg" || modo == "solo";

export function Muelle() {
  const modo = useZapada((s) => s.mode);
  const flo = useZapada((s) => s.flo);
  const frase = useTablatura((s) => s.visible);
  const foco = usePantalla((s) => s.foco);
  const compacta = useMedia(COMPACTA);
  const conFrase = modo != "libre" && frase;
  const caja = useRef<HTMLElement>(null);
  const barra = useRef<HTMLDivElement>(null);

  // cuánto tapa abajo: de ahí sale el alto del mástil (ver Zapada.tsx) y el
  // aire para llegar a lo último de la página
  useLayoutEffect(() => {
    const el = caja.current!;
    const raiz = document.documentElement.style;
    const medir = () => {
      const fija = getComputedStyle(el).position == "fixed";
      const alto = (fija ? el : barra.current!).offsetHeight;
      raiz.setProperty("--muelle", alto + "px");
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    ro.observe(barra.current!);
    addEventListener("resize", medir);
    return () => {
      ro.disconnect();
      removeEventListener("resize", medir);
      raiz.removeProperty("--muelle");
    };
  }, []);

  // en una pantalla muy baja el bloque entero no entra: quedan fijos solo los
  // botones y lo demás va en la página
  return (
    <section
      id="dock"
      ref={caja}
      aria-label="Tablatura y botones"
      className="fixed inset-x-0 bottom-0 z-4 border-t border-line bg-deep shadow-[0_-8px_24px_#0006] baja:static"
    >
      {!foco && !conFila(modo) && <HayMas />}
      <div className="in">
        {/* en concentración, de este bloque quedan la tablatura y Empezar */}
        {modo == "solo" && !foco && compacta && <LineaSolo />}
        {/* si al lado de los botones el mensaje queda angosto (el celular,
            una tableta), va en su propio renglón y los botones debajo */}
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 pb-1",
            foco && "hidden",
          )}
        >
          <Mensaje />
          <div className="ml-auto flex items-center gap-2 empty:hidden">
            <Deshacer />
            {modo == "libre" && <BotonesDelRegistro />}
            {modo == "preg" && <BotonGuardarFrase />}
            {modo == "riff" && <BotonReemplazar />}
            {conFila(modo) && <BotonTablatura />}
            {conFila(modo) && <BotonConcentracion />}
          </div>
        </div>
        {flo && conFila(modo) && (
          <div id="tf" className={FILA}>
            {conFrase ? <Pentagrama fondo="var(--deep)" /> : <LoQueSeToca />}
          </div>
        )}
      </div>
      <div
        ref={barra}
        className="bg-sea pb-[env(safe-area-inset-bottom)] baja:fixed baja:inset-x-0 baja:bottom-0 baja:z-4"
      >
        <Barra />
      </div>
    </section>
  );
}

/**
 * En Riffs y en el editor la página sigue debajo del bloque: el borde se
 * desvanece y una flecha lleva a lo que sigue, hasta llegar al final.
 */
function HayMas() {
  const [mas, setMas] = useState(false);
  useEffect(() => {
    const raiz = document.documentElement;
    const medir = () => setMas(raiz.scrollHeight - innerHeight - scrollY > 24);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(document.body);
    addEventListener("scroll", medir, { passive: true });
    addEventListener("resize", medir);
    return () => {
      ro.disconnect();
      removeEventListener("scroll", medir);
      removeEventListener("resize", medir);
    };
  }, []);
  if (!mas) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-full flex h-14 items-end justify-center bg-linear-to-t from-deep to-transparent pb-1.5 baja:hidden">
      <button
        type="button"
        id="haymas"
        aria-label="Ver lo que sigue"
        title="Ver lo que sigue"
        className="pointer-events-auto relative inline-flex size-8 min-h-0 items-center justify-center rounded-full bg-field p-0 text-ink ring-1 ring-line after:absolute after:-inset-1.5"
        onClick={() => scrollBy({ top: innerHeight / 2, behavior: "smooth" })}
      >
        <ChevronDown aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/**
 * Lo que dice la página, en un renglón arriba de la tablatura. Tiene siempre
 * el alto de dos líneas, así el mástil no cambia de alto cuando cambia el
 * texto; si no entra, se corta y "más" lo muestra entero encima, sin empujar
 * nada.
 */
function Mensaje() {
  const titulo = usePantalla((s) => s.titulo);
  const texto = usePantalla((s) => s.texto);
  const modo = useZapada((s) => s.mode);
  const tecnica = useTablatura((s) => (s.visible ? s.tecnica : ""));
  const clave = useTablatura((s) => s.tecnicaClave);
  // a lectores de pantalla se les anuncia cuando cambia el título (una
  // consigna, un turno, una toma guardada), no cada comentario de una nota
  const [anuncio, setAnuncio] = useState({ titulo, texto });
  if (anuncio.titulo != titulo) setAnuncio({ titulo, texto });
  const [cortado, abierto, setAbierto, parrafo] = useCortado(titulo + texto);
  const todo = (ids: boolean) => (
    <>
      <b id={ids ? "s1" : undefined} className="mr-2 font-semibold text-moon">
        {titulo}
      </b>
      <span id={ids ? "s2" : undefined} className="text-ink/90">
        {texto}
      </span>
    </>
  );
  return (
    <div
      id="say"
      className="relative flex h-11 min-w-[min(100%,26rem)] flex-1 items-center gap-4 text-[15px] leading-[1.4] max-[620px]:h-10 max-[620px]:text-sm"
    >
      <p ref={parrafo} className="line-clamp-2 max-w-none flex-1">
        {todo(true)}
      </p>
      {cortado && (
        <button
          type="button"
          aria-expanded={abierto}
          aria-controls="say-todo"
          className="shrink-0 self-end rounded-full px-1.5 text-sm font-semibold text-moon underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-white"
          onClick={() => setAbierto(!abierto)}
        >
          {abierto ? "menos" : "más"}
        </button>
      )}
      {cortado && abierto && (
        // encima del bloque, para no agrandarlo (ni achicar el mástil)
        <p
          id="say-todo"
          className="absolute inset-x-0 bottom-full z-10 mb-2 max-w-none rounded-xl bg-deep px-3.5 py-2.5 shadow-lg ring-1 ring-line"
        >
          {todo(false)}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {anuncio.titulo && `${anuncio.titulo}. ${anuncio.texto}`}
      </p>
      {(modo == "preg" || modo == "solo") && tecnica && (
        <b className="shrink-0 font-semibold text-soft max-[620px]:hidden">
          <TecnicaQueSuena texto={tecnica} clave={clave} />
        </b>
      )}
    </div>
  );
}

/**
 * ¿El párrafo no entra en sus dos líneas? Se mide cada vez que cambia el
 * texto o el ancho. Lo abierto se cierra al cambiar el texto.
 */
function useCortado(clave: string) {
  const parrafo = useRef<HTMLParagraphElement>(null);
  const [cortado, setCortado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [antes, setAntes] = useState(clave);
  if (antes != clave) {
    setAntes(clave);
    setAbierto(false);
  }
  useLayoutEffect(() => {
    const p = parrafo.current;
    if (!p) return;
    const medir = () => setCortado(p.scrollHeight > p.clientHeight + 1);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(p);
    return () => ro.disconnect();
  }, [clave]);
  return [cortado, abierto, setAbierto, parrafo] as const;
}

/** Un rato después de perder algo (una canción, un riff guardado): recuperarlo. */
function Deshacer() {
  const que = usePantalla((s) => s.deshacer);
  // en Libre comparte el renglón con otros dos botones: en el celular, ícono
  const libre = useZapada((s) => s.mode == "libre");
  if (!que) return null;
  return (
    <Button
      type="button"
      id="undo"
      variant="campo"
      size="pildora"
      className={cn(libre && "max-[620px]:w-11 max-[620px]:px-0")}
      onClick={() =>
        que == "riff"
          ? acciones.deshacerBorradoDeRiff()
          : acciones.deshacerCancion()
      }
    >
      <Undo2 aria-hidden />
      <span className={cn(libre && "max-[620px]:sr-only")}>Deshacer</span>
    </Button>
  );
}

/** Prende y apaga la fila de tablatura, justo arriba de ella. */
/** Entra al modo concentración (se sale con Esc o con su botón). */
function BotonConcentracion() {
  return (
    <Button
      type="button"
      id="conc"
      variant="borde"
      size="pildora"
      aria-label="Modo concentración"
      title="Modo concentración (C): solo el mástil, los acordes, la consigna, la tablatura y Empezar"
      className="w-11 px-0"
      onClick={() => tiendaPantalla.setState({ foco: true })}
    >
      <Maximize2 aria-hidden />
    </Button>
  );
}

function BotonTablatura() {
  const flo = useZapada((s) => s.flo);
  return (
    <Button
      type="button"
      id="flo"
      variant="borde"
      size="pildora"
      title="Tablatura siempre a la vista"
      className="max-[620px]:w-11 max-[620px]:px-0"
      aria-pressed={flo}
      onClick={() => cambiar({ flo: !flo })}
    >
      <PanelBottom aria-hidden />
      <span className="max-[620px]:sr-only">Tablatura</span>
    </Button>
  );
}

/** En Libre: escuchar lo último que se tocó y guardarlo. */
function BotonesDelRegistro() {
  const vivo = useRegistro((s) => s.vivo);
  const ultima = useRegistro((s) => s.toma);
  const hayAlgo = useRegistro(hayParaGuardar);
  const suena = useToma((s) => s.suena);
  const toma = vivo ? null : ultima;
  const suenaEsta = !!toma && suena == toma.id;
  return (
    <>
      {toma && (
        <Button
          type="button"
          variant="campo"
          size="pildora"
          className="max-[620px]:w-11 max-[620px]:px-0"
          aria-pressed={suenaEsta}
          onClick={() =>
            suenaEsta
              ? acciones.pararToma()
              : acciones.escucharToma(toma.id, false)
          }
        >
          {suenaEsta ? <Square aria-hidden /> : <Play aria-hidden />}
          <span className="max-[620px]:sr-only">
            {suenaEsta ? "Parar" : "Escuchar"}
          </span>
        </Button>
      )}
      <Button
        type="button"
        id="rec"
        variant="campo"
        size="pildora"
        className="max-[620px]:w-11 max-[620px]:px-0"
        disabled={!hayAlgo}
        title="Guarda lo que vienen tocando vos y la página"
        onClick={() => acciones.guardarRegistro()}
      >
        <Save aria-hidden />
        <span className="max-[620px]:sr-only">Guardar toma</span>
      </Button>
      <BotonTomas />
    </>
  );
}

/** En Frases: la frase que se ve, a Mis creaciones. */
function BotonGuardarFrase() {
  return (
    <Button
      type="button"
      id="gfr"
      variant="campo"
      size="pildora"
      className="max-[620px]:w-11 max-[620px]:px-0"
      title="Guardar esta frase en Mis creaciones"
      onClick={() => acciones.guardarFrase()}
    >
      <Star aria-hidden />
      <span className="max-[620px]:sr-only">Guardar frase</span>
    </Button>
  );
}

/** En Riffs: poner la nota que se tocó en el mástil en lugar de la elegida. */
function BotonReemplazar() {
  const candidata = useRiff((s) => s.candidata);
  if (!candidata) return null;
  return (
    <Button
      type="button"
      id="reem"
      variant="coral"
      size="pildora"
      onClick={() => acciones.reemplazarNotaRiff()}
    >
      <Replace aria-hidden />
      Reemplazar por esta
    </Button>
  );
}

/** Abre Mis creaciones en las tomas; dice cuántas hay. */
function BotonTomas() {
  const cuantas = useTomas((s) => s.lista.length);
  // un rato después de guardar una, la cuenta se ilumina
  const recien = usePantalla((s) => s.recien != null);
  return (
    <Button
      type="button"
      id="tms"
      variant="borde"
      size="pildora"
      className="max-[620px]:px-2.5"
      title="Ver las tomas guardadas"
      aria-label={`Tomas, ${cuantas} ${cuantas == 1 ? "guardada" : "guardadas"}`}
      aria-haspopup="dialog"
      onClick={() => verTomas("tms")}
    >
      <ListMusic aria-hidden />
      <span className="max-[620px]:sr-only">Tomas</span>
      <span
        aria-hidden
        className={cn(
          "min-w-5 rounded-full px-1.5 text-sm leading-5 tabular-nums",
          recien ? "bg-moon text-deep" : "bg-field",
        )}
      >
        {cuantas}
      </span>
    </Button>
  );
}

function LoQueSeToca() {
  const libre = useZapada((s) => s.mode == "libre");
  const vivo = useRegistro((s) => s.vivo);
  const ultima = useRegistro((s) => s.toma);
  if (vivo) return <FilaEnVivo vivo={vivo} />;
  if (libre && ultima) return <FilaParada toma={ultima} />;
  return (
    <Vacia
      texto={
        libre
          ? "Se va anotando acá lo que toques en el mástil y lo que improvise la página. Después decidís si lo guardás."
          : "Dale a Empezar: lo que toques en el mástil se va anotando acá."
      }
    />
  );
}

/** El ancho de la fila, al día. */
function useAncho(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, ancho];
}

/** Las seis cuerdas, de lado a lado. */
const Cuerdas = ({ ancho }: { ancho: number | string }) => (
  <>
    {[1, 2, 3, 4, 5, 6].map((s) => (
      <line
        key={s}
        stroke={RAYA}
        x1={0}
        x2={ancho}
        y1={lineaDe(s)}
        y2={lineaDe(s)}
      />
    ))}
  </>
);

/** Lo de la izquierda, si sigue, se desvanece. */
const DESVANECIDA =
  "data-corrida:[mask-image:linear-gradient(to_right,transparent,black_18%)]";

const TEXTO_DEL_SVG = {
  textAnchor: "middle",
  fontSize: 16,
  fontWeight: 700,
  fill: "#fff",
} as const;

/** La fila sin nada anotado: solo el aviso, entre dos rayas de cuerda. */
function Vacia({ texto }: { texto: string }) {
  return (
    <div className="flex h-full items-center border-y border-dashed border-[#55797f]/60">
      <p className="mx-auto max-w-[60ch] px-4 text-center text-[15px] leading-snug text-soft max-[620px]:text-sm">
        {texto}
      </p>
    </div>
  );
}

/**
 * Con la banda sonando: lo que suena queda a unos tres cuartos de la fila y
 * el resto se corre. El desplazamiento se aplica directo al SVG, en cada
 * cuadro, sin volver a dibujar las notas.
 */
function FilaEnVivo({ vivo }: { vivo: EnVivo }) {
  const [caja, ancho] = useAncho();
  const fila = useRef<SVGGElement>(null);
  const linea = useRef<SVGLineElement>(null);
  const { base, notas, acordes, paso } = vivo;
  // las notas, contadas desde el primer compás que se dibuja
  const desde = base * 16;
  const propias = useMemo(
    () => notas.map((n) => ({ ...n, b: n.b - desde })),
    [notas, desde],
  );
  const compas = Math.max(0, paso >> 4);
  const d = useMemo(
    () =>
      dibujarToma(
        { compases: compas - base + 2, notas: propias },
        0,
        (k) => acordes[base + k] ?? "",
        false,
        true,
      ),
    [compas, base, propias, acordes],
  );
  useLayoutEffect(() => {
    const ancla = ancho * 0.75;
    const mover = () => {
      const x = xEnFila(tiendaRegistro.getState().ahora);
      const corrida = Math.min(0, ancla - x);
      fila.current?.setAttribute("transform", `translate(${corrida} 0)`);
      linea.current?.setAttribute("transform", `translate(${x + corrida} 0)`);
      if (caja.current) {
        if (corrida < -20) caja.current.dataset.corrida = "";
        else delete caja.current.dataset.corrida;
      }
    };
    mover();
    return tiendaRegistro.subscribe(mover);
  }, [ancho, caja]);
  return (
    <div ref={caja} className={cn("overflow-hidden", DESVANECIDA)}>
      <svg
        aria-hidden="true"
        className="block w-full"
        height={ALTO_RENGLON}
        {...TEXTO_DEL_SVG}
      >
        <Cuerdas ancho="100%" />
        <g ref={fila}>
          <g transform={`translate(${xDelCompas(base)} 0)`}>
            <Pauta r={d.renglones[0]} d={d} sinCuerdas primero={base + 1} />
            <NotasDelRenglon
              r={d.renglones[0]}
              notas={propias}
              donde={paso - desde}
            />
          </g>
        </g>
        <line
          ref={linea}
          stroke="var(--moon)"
          strokeWidth={2}
          opacity={0.7}
          y1={lineaDe(1) - 12}
          y2={lineaDe(6) + 12}
        />
      </svg>
    </div>
  );
}

/** Con la banda parada: la toma entera, en una fila que se desplaza. */
function FilaParada({ toma }: { toma: Toma }) {
  const [caja, ancho] = useAncho();
  const nn = useZapada((s) => s.nn);
  const nombres = useMemo(
    () => formasDeLaCancion(toma.cancion, nn).map((v) => v[0]),
    [toma.cancion, nn],
  );
  const d = useMemo(
    () =>
      dibujarToma(
        toma,
        0,
        (k) => nombres[(toma.desde + k) % nombres.length],
        false,
        true,
      ),
    [toma, nombres],
  );
  const largo = Math.max(ancho, d.ancho);
  const donde = useToma((s) => (s.suena == toma.id ? s.donde : null));
  // se ve lo último que se tocó; mientras suena, se acompaña
  const ultima = toma.notas.reduce((x, n) => Math.max(x, n.b), 0);
  const a = donde ?? ultima;
  const tramo = donde == null ? -1 : Math.floor(donde / 8);
  useEffect(() => {
    const el = caja.current;
    if (!el || !ancho) return;
    el.scrollTo({
      left: xEnFila(a) - ancho * 0.75,
      behavior: donde == null ? "auto" : "smooth",
    });
  }, [tramo, ultima, ancho]); // eslint-disable-line react-hooks/exhaustive-deps
  const [corrida, setCorrida] = useState(false);
  return (
    <div
      ref={caja}
      tabIndex={0}
      role="group"
      aria-label="Lo que tocaste, en tablatura. Se desplaza de costado."
      data-corrida={corrida ? "" : undefined}
      onScroll={(e) => setCorrida(e.currentTarget.scrollLeft > 20)}
      className={cn(
        "[scrollbar-width:thin] overflow-x-auto overflow-y-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-white",
        DESVANECIDA,
      )}
    >
      <svg
        aria-hidden="true"
        className="block max-w-none"
        width={largo || undefined}
        height={ALTO_RENGLON}
        {...TEXTO_DEL_SVG}
      >
        <Cuerdas ancho={largo} />
        <Pauta r={d.renglones[0]} d={d} sinCuerdas />
        <NotasDelRenglon r={d.renglones[0]} notas={toma.notas} donde={donde} />
        {donde != null && (
          <line
            stroke="var(--moon)"
            strokeWidth={2}
            opacity={0.7}
            x1={xEnFila(donde)}
            x2={xEnFila(donde)}
            y1={lineaDe(1) - 12}
            y2={lineaDe(6) + 12}
          />
        )}
      </svg>
    </div>
  );
}
