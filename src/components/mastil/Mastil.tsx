"use client";

/*
 * El mástil como un mar, en 2.5D. El cielo, el agua y las cuerdas se dibujan
 * en un canvas; las notas son botones (accesibles con teclado y lector de
 * pantalla) con forma de disco apoyado sobre el mástil, que flotan con el
 * agua. Lo usan la app y el laboratorio.
 */
import { cn } from "cn";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import type { Toque } from "./enlaces";
import {
  CANAL,
  VARIANTES,
  anchoMinimo,
  masCercana,
  necesitaCanal,
  posicionDeNota,
  proyectar,
  trastesALaVista,
  zDeCuerda,
  type VarianteId,
  type Vista,
} from "./geometria";
import {
  Superficie,
  amanecerDe,
  cuerdaYTraste,
  dibujarEscena,
  escalaDeDiscos,
  zonaQueSigue,
} from "./mar";
import { direccionDe, extremo, laDelTab, vecina } from "./navegar";
import type { Efectos, EstiloEnlaces, NotaDelMastil } from "./tipos";
import s from "./Mastil.module.css";

export type { Efectos, EstiloEnlaces, NotaDelMastil } from "./tipos";

export interface MastilProps {
  notas: readonly NotaDelMastil[];
  primerTraste: number;
  ultimoTraste: number;
  /** Últimos toques, del más viejo al más nuevo (t en s, con performance.now). */
  toques: readonly Toque[];
  sugeridas: readonly number[];
  variante: VarianteId;
  efectos: Efectos;
  enlaces: EstiloEnlaces;
  zurdo?: boolean;
  /** Luces de la costa: una letra (r, c o t) por frase terminada. */
  luces?: string;
  /** Zona clara fija; si no hay, sigue a la última nota tocada. */
  zona?: { desde: number; hasta: number } | null;
  /** Lo que tapa la cabecera desde arriba, en px: la 1ª cuerda va debajo. */
  techo?: number;
  /** Solo el mar, sin mástil. */
  soloAgua?: boolean;
  /** Nombrar las cuerdas en letras (E A D) y no en Do Re Mi. */
  letras?: boolean;
  /** Resaltar un tipo de nota (reposo, color o tensión): las demás se apagan. */
  resalta?: "r" | "c" | "t" | null;
  onTocar(n: NotaDelMastil): void;
  className?: string;
}

const CUERDAS = ["Mi", "Si", "Sol", "Re", "La", "Mi"];
const CUERDAS_EN_LETRAS = ["E", "B", "G", "D", "A", "E"];
/** Con menos alto (la franja del editor, Riffs en el celular) el renglón de trastes aplastaría las cuerdas. */
const ALTO_CON_VENTANA = 280;
const ahora = () => performance.now() / 1000;
const DESCRIPCION =
  "El mástil como un mar: las cuerdas suben donde hay tensión y bajan donde hay reposo";

const vistaDe = (
  tam: { ancho: number; alto: number },
  p: Pick<
    MastilProps,
    "primerTraste" | "ultimoTraste" | "variante" | "zurdo" | "techo"
  >,
): Vista => ({
  ...tam,
  primerTraste: p.primerTraste,
  ultimoTraste: p.ultimoTraste,
  profundidad: VARIANTES[p.variante].profundidad,
  zurdo: p.zurdo,
  techo: p.techo,
});

export function Mastil(p: MastilProps) {
  const raiz = useRef<HTMLDivElement>(null);
  const desliza = useRef<HTMLDivElement>(null);
  const interior = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const botones = useRef(new Map<number, HTMLButtonElement>());
  const [tam, setTam] = useState({ ancho: 0, alto: 0 });
  /** La nota que tuvo el foco por última vez (la parada de Tab del mástil). */
  const [foco, setFoco] = useState<number | null>(null);
  /** El ancho de todo el mástil, con la columna de las cuerdas si la hay. */
  const [anchoTotal, setAnchoTotal] = useState(0);
  const [altoTotal, setAltoTotal] = useState(0);
  /** Si se desliza: qué trastes se ven, "4–8". */
  const [ventana, setVentana] = useState("");
  const props = useRef(p);
  const superficie = useRef(new Superficie());
  // estado de la animación: amanecer, centro de la zona que sigue, reloj
  const anim = useRef({ amanecer: 0.3, centro: 7, antes: 0, visible: true });
  const pinta = useRef<(dt: number, inmediato: boolean) => void>(() => {});

  const nf = p.ultimoTraste - p.primerTraste + 1;
  const V = VARIANTES[p.variante];
  const vista = vistaDe(tam, p);
  const zz = tam.ancho ? escalaDeDiscos(vista) : 1;
  const canal =
    anchoTotal > 0 &&
    !p.soloAgua &&
    necesitaCanal(vistaDe({ ancho: anchoTotal, alto: tam.alto }, p));

  const seDesliza =
    canal &&
    anchoMinimo(nf) > anchoTotal - CANAL &&
    altoTotal >= ALTO_CON_VENTANA;

  useLayoutEffect(() => {
    props.current = p;
  });

  // tamaño: el interior es más ancho que la pantalla si hay muchos trastes
  useEffect(() => {
    const e = interior.current;
    if (!e) return;
    const ro = new ResizeObserver(([x]) =>
      setTam({
        ancho: Math.round(x.contentRect.width),
        alto: Math.round(x.contentRect.height),
      }),
    );
    ro.observe(e);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const e = raiz.current;
    if (!e) return;
    const ro = new ResizeObserver(([x]) => {
      setAnchoTotal(Math.round(x.contentRect.width));
      setAltoTotal(Math.round(x.contentRect.height));
    });
    ro.observe(e);
    return () => ro.disconnect();
  }, []);

  // si se desliza, un borde desvanecido avisa de qué lado hay más trastes, y
  // abajo se lee cuáles se ven
  const { primerTraste, ultimoTraste, zurdo } = p;
  useEffect(() => {
    const R = desliza.current;
    const e = raiz.current;
    if (!R || !e) return;
    const bordes = () => {
      const max = R.scrollWidth - R.clientWidth;
      e.toggleAttribute("data-izq", R.scrollLeft > 2);
      e.toggleAttribute("data-der", R.scrollLeft < max - 2);
      const v = trastesALaVista(
        vistaDe(tam, props.current),
        R.scrollLeft,
        R.clientWidth,
      );
      setVentana(v ? v.join("–") : "");
    };
    bordes();
    R.addEventListener("scroll", bordes, { passive: true });
    return () => R.removeEventListener("scroll", bordes);
  }, [tam, primerTraste, ultimoTraste, zurdo]);

  // el lienzo y el cuadro de animación
  useEffect(() => {
    const c = lienzo.current;
    if (!c || !tam.ancho) return;
    const r = Math.min(2, devicePixelRatio || 1);
    c.width = tam.ancho * r;
    c.height = tam.alto * r;
    const x = c.getContext("2d")!;
    x.setTransform(r, 0, 0, r, 0, 0);
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");

    pinta.current = (dt, inmediato) => {
      const q = props.current;
      const v = vistaDe(tam, q);
      const t = ahora();
      const a = anim.current;
      const calma = quieto.matches;
      const meta = amanecerDe(q.luces?.length ?? 0);
      a.amanecer += (meta - a.amanecer) * (inmediato ? 1 : dt * 0.4);
      const ultimo = q.toques[q.toques.length - 1];
      if (ultimo) {
        const f = cuerdaYTraste(ultimo.i).f;
        const paso = calma || inmediato ? 1 : Math.min(1, dt * 3);
        a.centro += (f - a.centro) * paso;
      }
      superficie.current.actualizar(q.notas, v, dt, inmediato || calma);
      const pos = dibujarEscena(x, {
        vista: v,
        variante: q.variante,
        notas: q.notas,
        toques: q.toques,
        sugeridas: q.sugeridas,
        efectos: q.efectos,
        enlaces: q.enlaces,
        luces: q.luces ?? "",
        amanecer: a.amanecer,
        zona: q.zona ?? (ultimo ? zonaQueSigue(a.centro, v) : null),
        soloAgua: !!q.soloAgua,
        radio: 20 * escalaDeDiscos(v),
        superficie: superficie.current,
        ahora: t,
        t: calma ? 3 : t,
        quieto: calma,
      });
      for (const [i, b] of botones.current) {
        const z = pos.get(i);
        if (z)
          b.style.transform = `translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px)`;
      }
    };
    pinta.current(0, true);

    let id = 0;
    const cuadro = (ms: number) => {
      id = requestAnimationFrame(cuadro);
      const a = anim.current;
      const dt = (ms - a.antes) / 1000;
      if (dt < (quieto.matches ? 0.12 : 0.031)) return;
      if (!a.visible || document.hidden) return;
      a.antes = ms;
      pinta.current(Math.min(0.1, dt), false);
    };
    id = requestAnimationFrame(cuadro);
    return () => {
      cancelAnimationFrame(id);
      pinta.current = () => {};
    };
  }, [tam]);

  // no se anima lo que no se ve
  useEffect(() => {
    const e = desliza.current;
    if (!e) return;
    const io = new IntersectionObserver(([x]) => {
      anim.current.visible = x.isIntersecting;
    });
    io.observe(e);
    return () => io.disconnect();
  }, []);

  // cada render repinta enseguida: los discos nuevos aparecen en su lugar
  useLayoutEffect(() => {
    pinta.current(0, false);
  });

  // al arrancar, si no entra todo, el mástil se centra cerca del traste 6
  useEffect(() => {
    const R = desliza.current;
    const q = props.current;
    if (!R || !tam.ancho || q.toques.length) return;
    if (R.scrollWidth > R.clientWidth + 4)
      R.scrollLeft =
        posicionDeNota({ s: 3, f: 6 }, vistaDe(tam, q)).x -
        R.clientWidth / 2 -
        20;
  }, [tam, nf]);

  // cada toque: el disco salta y se ilumina, y la pantalla lo sigue
  const ultimo = p.toques[p.toques.length - 1];
  useEffect(() => {
    if (!ultimo) return;
    const q = props.current;
    const R = desliza.current;
    if (R && R.scrollWidth > R.clientWidth + 4) {
      const n = cuerdaYTraste(ultimo.i);
      const x = posicionDeNota(n, vistaDe(tam, q)).x - R.scrollLeft;
      if (x < 90 || x > R.clientWidth - 50)
        R.scrollTo({
          left: x + R.scrollLeft - R.clientWidth / 2,
          behavior: "smooth",
        });
    }
    const b = botones.current.get(ultimo.i);
    if (!b) return;
    const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
    b.querySelector<HTMLElement>("[data-cara]")?.animate(
      [
        { backgroundColor: "#ffffff", borderColor: "#ffffff" },
        { backgroundColor: "#ffffff", borderColor: "#ffffff", offset: 0.5 },
        {},
      ],
      { duration: 520, easing: "ease-out" },
    );
    if (q.efectos.salto && !calma)
      b.querySelector<HTMLElement>("[data-pieza]")?.animate(
        [
          { translate: "0 0" },
          {
            translate: "0 -14px",
            offset: 0.35,
            easing: "cubic-bezier(.3,0,.6,1)",
          },
          { translate: "0 0", offset: 0.75 },
          { translate: "0 -3px", offset: 0.87 },
          { translate: "0 0" },
        ],
        { duration: 480, easing: "cubic-bezier(.2,.8,.3,1)" },
      );
    // solo importa el toque nuevo, no el tamaño
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ultimo]);

  /** La nota cuyo disco está más cerca de donde se apoyó el dedo. */
  const laMasCercana = (e: { clientX: number; clientY: number }) => {
    const centros = [...botones.current].map(([i, b]) => {
      const r = b.getBoundingClientRect();
      return { i, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    const i = masCercana(centros, e.clientX, e.clientY);
    return props.current.notas.find((n) => n.i == i);
  };

  const listo = tam.ancho > 0 && !p.soloAgua;
  const sug = new Set(p.sugeridas);
  // una sola parada de Tab: la nota que la tiene (ver navegar.ts)
  const conTab = listo ? laDelTab(p.notas, foco, p.sugeridas)?.i : undefined;
  /** Lleva el foco a otra nota, con las flechas o Inicio y Fin. */
  const moverFoco = (desde: NotaDelMastil, key: string) => {
    const d = direccionDe(key);
    const a =
      d != null
        ? vecina(p.notas, desde, d, p.zurdo)
        : key == "Home" || key == "End"
          ? extremo(p.notas, desde, key == "End", p.zurdo)
          : null;
    if (a === null) return false;
    if (a) {
      setFoco(a.i);
      botones.current.get(a.i)?.focus();
    }
    return true;
  };
  const cuerdaActiva = ultimo ? cuerdaYTraste(ultimo.i).s : 0;

  return (
    <div
      ref={raiz}
      className={cn(s.raiz, p.className)}
      data-variante={p.variante}
      data-canal={canal || undefined}
      data-ventana={seDesliza || undefined}
      style={{ "--canal": `${CANAL}px` } as CSSProperties}
      data-resalta={p.resalta || undefined}
    >
      <div ref={desliza} className={s.desliza}>
        <div
          ref={interior}
          className={s.interior}
          style={{ minWidth: anchoMinimo(nf) }}
        >
          <canvas
            ref={lienzo}
            className={s.lienzo}
            role="img"
            aria-label={DESCRIPCION}
          />
          {listo &&
            p.notas.map((n) => {
              const escala = proyectar(0.5, zDeCuerda(n.s), vista).escala;
              return (
                <button
                  key={n.i}
                  ref={(e) => {
                    if (e) botones.current.set(n.i, e);
                    else botones.current.delete(n.i);
                  }}
                  type="button"
                  className={s.disco}
                  data-tipo={n.tipo}
                  data-fantasma={n.fantasma || undefined}
                  data-sugerida={(sug.has(n.i) && !n.activa) || undefined}
                  data-activa={n.activa || undefined}
                  data-proxima={n.proxima || undefined}
                  data-tenue={n.tenue || undefined}
                  data-largo={n.etiqueta.length > 3 || undefined}
                  data-enlaces={p.enlaces}
                  aria-label={n.descripcion}
                  tabIndex={n.i == conTab ? 0 : -1}
                  style={
                    {
                      "--d": `${(40 * zz * escala).toFixed(1)}px`,
                      "--a": V.acostado,
                      "--c": `${(V.canto * zz * escala).toFixed(1)}px`,
                      zIndex: n.activa ? 20 : 10 + n.s,
                    } as CSSProperties
                  }
                  onPointerDown={(e) => {
                    e.currentTarget.dataset.conPuntero = "";
                    if (e.button < 1) p.onTocar(laMasCercana(e) ?? n);
                  }}
                  onFocus={() => setFoco(n.i)}
                  onBlur={(e) => {
                    delete e.currentTarget.dataset.conPuntero;
                  }}
                  onKeyDown={(e) => {
                    if (moverFoco(n, e.key)) {
                      e.preventDefault();
                      return;
                    }
                    // si el foco llegó con el mouse o el dedo, la barra
                    // espaciadora es de la banda (src/motor/sesion)
                    const espacio =
                      e.key == " " &&
                      !("conPuntero" in e.currentTarget.dataset);
                    if ((e.key == "Enter" || espacio) && !e.repeat) {
                      e.preventDefault();
                      p.onTocar(n);
                    }
                  }}
                >
                  <span className={s.pieza} data-pieza>
                    <span className={s.halo} />
                    <span className={s.sombra} />
                    <span className={s.canto} />
                    <span className={s.cara} data-cara />
                    <span className={s.etiqueta}>{n.etiqueta}</span>
                    {n.orden != null && (
                      <span className={s.orden}>{n.orden}</span>
                    )}
                  </span>
                </button>
              );
            })}
        </div>
      </div>
      {listo && (
        <>
          <span className={s.bordeIzq} aria-hidden />
          <span className={s.bordeDer} aria-hidden />
        </>
      )}
      {listo && seDesliza && ventana && (
        <p className={s.ventana} aria-hidden>
          <span className={s.masIzq}>‹</span>
          Trastes {ventana} · deslizá
          <span className={s.masDer}>›</span>
        </p>
      )}
      {listo && (
        <div className={s.cuerdas} aria-hidden>
          {(p.letras ? CUERDAS_EN_LETRAS : CUERDAS).map((c, i) => (
            <span
              key={i}
              data-activa={cuerdaActiva == i + 1 || undefined}
              style={{ top: proyectar(0, zDeCuerda(i + 1), vista).y }}
            >
              {i + 1}ª {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
