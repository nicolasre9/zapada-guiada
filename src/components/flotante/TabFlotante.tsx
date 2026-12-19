"use client";

/*
 * La tablatura flotante: una sola fila, siempre a la vista abajo de la
 * pantalla, en Libre, Frases y Solo. En Frases y en Solo muestra la frase de
 * la página; en Libre (y en Solo cuando tocás vos), lo que se va tocando.
 * Mientras suena la banda la fila se corre sola y lo viejo se desvanece a la
 * izquierda; con la banda parada se desplaza entera con el dedo o la rueda.
 */
import { Play, Save, Square, X } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import { Pentagrama } from "@/components/tablatura/Tablatura";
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
import { acciones } from "@/estado/puente";
import {
  hayParaGuardar,
  tiendaRegistro,
  useRegistro,
  type EnVivo,
} from "@/estado/registro";
import { useTablatura } from "@/estado/tablatura";
import { useToma } from "@/estado/toma";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

/** Lo que tapa abajo de la página (para poder llegar a lo último). */
const LUGAR = "h-[214px]";
/** El alto de la fila: siempre el mismo, con barra para desplazarla o sin ella. */
const FILA = "h-[160px]";

export function TabFlotante() {
  const modo = useZapada((s) => s.mode);
  const frase = useTablatura((s) => s.visible);
  return (
    <>
      <div aria-hidden className={LUGAR} />
      <section
        id="tf"
        aria-label="Tablatura"
        className="fixed inset-x-0 bottom-0 z-4 border-t border-line bg-deep pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_#0006]"
      >
        <div className="in pt-1.5 pb-1">
          {modo != "libre" && frase ? <DeLaFrase /> : <LoQueSeToca />}
        </div>
      </section>
    </>
  );
}

/** Arriba de la fila: qué se ve, los botones y la cruz para esconderla. */
function Titulo(p: {
  titulo: string;
  detalle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center gap-2">
      <p className="max-w-none min-w-0 flex-1 truncate text-[15px]">
        <b className="font-semibold">{p.titulo}</b>
        {p.detalle && <span className="ml-2.5 text-soft">{p.detalle}</span>}
      </p>
      {p.children}
      <Button
        type="button"
        variant="borde"
        size="pildora-icon"
        className="size-11 ring-0"
        aria-label="Esconder la tablatura"
        title="Esconder la tablatura"
        onClick={() => {
          cambiar({ flo: false });
          // el foco va al botón que la vuelve a mostrar
          document.getElementById("flo")?.focus({ preventScroll: true });
        }}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}

function DeLaFrase() {
  const titulo = useTablatura((s) => s.titulo);
  const tecnica = useTablatura((s) => s.tecnica);
  return (
    <>
      <Titulo
        titulo={titulo}
        detalle={<b className="font-bold text-moon">{tecnica}</b>}
      />
      <div className={FILA}>
        <Pentagrama fondo="var(--deep)" />
      </div>
    </>
  );
}

function LoQueSeToca() {
  const libre = useZapada((s) => s.mode == "libre");
  const vivo = useRegistro((s) => s.vivo);
  const ultima = useRegistro((s) => s.toma);
  const hayAlgo = useRegistro(hayParaGuardar);
  const suena = useToma((s) => s.suena);
  const toma = libre && !vivo ? ultima : null;
  const cuantas = vivo?.cuantas ?? toma?.notas.length ?? 0;
  const suenaEsta = !!toma && suena == toma.id;
  return (
    <>
      <Titulo
        titulo={
          toma
            ? "Lo último, sin guardar"
            : libre
              ? "Lo que van tocando"
              : "Lo que vas tocando"
        }
        detalle={cuantas > 0 && `${cuantas} ${cuantas == 1 ? "nota" : "notas"}`}
      >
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
        {libre && (
          <Button
            type="button"
            id="rec"
            variant="campo"
            size="pildora"
            disabled={!hayAlgo}
            onClick={() => acciones.guardarRegistro()}
          >
            <Save aria-hidden />
            Guardar toma
          </Button>
        )}
      </Titulo>
      <div className={FILA}>
        {vivo ? (
          <FilaEnVivo vivo={vivo} />
        ) : toma ? (
          <FilaParada toma={toma} />
        ) : (
          <Vacia
            texto={
              libre
                ? "Tocá en el mástil o dejá que improvise la página: se va anotando acá, y después decidís si lo guardás."
                : "Dale a Empezar: lo que toques en el mástil se va anotando acá."
            }
          />
        )}
      </div>
    </>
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

function Vacia({ texto }: { texto: string }) {
  return (
    <div className="relative">
      <svg
        aria-hidden="true"
        className="block w-full opacity-60"
        height={ALTO_RENGLON}
      >
        <Cuerdas ancho="100%" />
      </svg>
      <p className="absolute inset-0 m-auto h-fit max-w-[52ch] bg-deep px-4 py-2 text-center text-[15px] text-soft">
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
  const nombres = useMemo(
    () => formasDeLaCancion(toma.cancion).map((v) => v[0]),
    [toma.cancion],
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
