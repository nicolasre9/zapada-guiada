"use client";

/*
 * Mástil en 2.5D: el mar y las cuerdas se dibujan en un canvas; las notas
 * son botones (accesibles con teclado y lector de pantalla) con forma de
 * disco apoyado sobre el mástil.
 */
import { cn } from "cn";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import {
  dibujarToques,
  enlacesClasicos,
  enlacesRenovados,
  vibracion,
  type DatosEnlaces,
} from "./dibujo";
import { resoluciones, type NotaVisible, type Toque } from "./enlaces";
import {
  VARIANTES,
  posicionDeNota,
  proyectar,
  uDeTraste,
  zDeCuerda,
  type VarianteId,
  type Vista,
} from "./geometria";
import s from "./Mastil.module.css";

export interface Efectos {
  /** Onda sobre el mar y la cuerda que vibra. */
  onda: boolean;
  /** El disco salta al tocarlo. */
  salto: boolean;
  /** Un brillo del color de la función. */
  brillo: boolean;
}

export type EstiloEnlaces = "clasicos" | "renovados";

export interface NotaDelMastil extends NotaVisible {
  etiqueta: string;
  /** Texto para lectores de pantalla. */
  descripcion: string;
}

export interface MastilProps {
  notas: readonly NotaDelMastil[];
  primerTraste: number;
  ultimoTraste: number;
  toques: readonly Toque[];
  sugeridas: readonly number[];
  variante: VarianteId;
  efectos: Efectos;
  enlaces: EstiloEnlaces;
  zurdo?: boolean;
  onTocar(n: NotaDelMastil): void;
  className?: string;
}

/** Radio de un disco a escala 1 (el mismo cálculo que el diámetro en Mastil). */
const radioDisco = (v: {
  ancho: number;
  primerTraste: number;
  ultimoTraste: number;
}) =>
  Math.min(46, (v.ancho / (v.ultimoTraste - v.primerTraste + 1)) * 0.62) / 2;
const MARCAS = [3, 5, 7, 9, 12, 15, 17];
const ahora = () => performance.now() / 1000;

export function Mastil(p: MastilProps) {
  const raiz = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const botones = useRef(new Map<number, HTMLButtonElement>());
  const [tam, setTam] = useState({ ancho: 0, alto: 0 });
  const props = useRef(p);
  useEffect(() => {
    props.current = p;
  });

  const V = VARIANTES[p.variante];
  const vista: Vista = useMemo(
    () => ({
      ...tam,
      primerTraste: p.primerTraste,
      ultimoTraste: p.ultimoTraste,
      profundidad: V.profundidad,
      zurdo: p.zurdo,
    }),
    [tam, p.primerTraste, p.ultimoTraste, V.profundidad, p.zurdo],
  );
  const vistaRef = useRef(vista);
  useEffect(() => {
    vistaRef.current = vista;
  }, [vista]);

  // tamaño
  useEffect(() => {
    const e = raiz.current;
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

  // el disco salta y se ilumina al tocarlo
  const ultimo = p.toques[p.toques.length - 1];
  useEffect(() => {
    if (!ultimo) return;
    const b = botones.current.get(ultimo.i);
    if (!b) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cara = b.querySelector<HTMLElement>("[data-cara]");
    cara?.animate(
      [
        { backgroundColor: "#ffffff", borderColor: "#ffffff" },
        { backgroundColor: "#ffffff", borderColor: "#ffffff", offset: 0.5 },
        {},
      ],
      { duration: 520, easing: "ease-out" },
    );
    if (props.current.efectos.salto && !quieto)
      b.querySelector<HTMLElement>("[data-pieza]")?.animate(
        [
          { transform: "translateY(0)" },
          {
            transform: "translateY(calc(var(--d) * -0.34))",
            offset: 0.35,
            easing: "cubic-bezier(.3,0,.6,1)",
          },
          { transform: "translateY(0)", offset: 0.75 },
          { transform: "translateY(calc(var(--d) * -0.06))", offset: 0.87 },
          { transform: "translateY(0)" },
        ],
        { duration: 480, easing: "cubic-bezier(.2,.8,.3,1)" },
      );
  }, [ultimo]);

  // canvas: mar, cuerdas, ondas y enlaces
  useEffect(() => {
    const c = lienzo.current;
    if (!c || !tam.ancho) return;
    const r = Math.min(2, devicePixelRatio || 1);
    c.width = tam.ancho * r;
    c.height = tam.alto * r;
    const x = c.getContext("2d")!;
    x.setTransform(r, 0, 0, r, 0, 0);
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0;
    const cuadro = () => {
      id = requestAnimationFrame(cuadro);
      dibujar(x, props.current, vistaRef.current, ahora(), quieto.matches);
    };
    cuadro();
    return () => cancelAnimationFrame(id);
  }, [tam]);

  const base =
    radioDisco({
      ...tam,
      primerTraste: p.primerTraste,
      ultimoTraste: p.ultimoTraste,
    }) * 2;
  const sug = new Set(p.sugeridas);

  return (
    <div ref={raiz} className={cn(s.raiz, p.className)}>
      <canvas ref={lienzo} className={s.lienzo} aria-hidden />
      {tam.ancho > 0 &&
        p.notas.map((n) => {
          const q = posicionDeNota(n, vista);
          const d = base * q.escala;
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
              data-sugerida={sug.has(n.i) || undefined}
              data-enlaces={p.enlaces}
              aria-label={n.descripcion}
              style={
                {
                  "--d": `${d.toFixed(1)}px`,
                  "--a": V.acostado,
                  "--c": `${(V.canto * q.escala).toFixed(1)}px`,
                  transform: `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`,
                  zIndex: 10 + n.s,
                } as CSSProperties
              }
              onPointerDown={(e) => {
                if (e.button < 1) p.onTocar(n);
              }}
              onKeyDown={(e) => {
                if ((e.key == "Enter" || e.key == " ") && !e.repeat) {
                  e.preventDefault();
                  p.onTocar(n);
                }
              }}
            >
              <span className={s.halo} />
              <span className={s.pieza} data-pieza>
                <span className={s.sombra} />
                <span className={s.canto} />
                <span className={s.cara} data-cara />
                <span className={s.etiqueta}>{n.etiqueta}</span>
              </span>
            </button>
          );
        })}
    </div>
  );
}

/* ---------- dibujo ---------- */

function dibujar(
  x: CanvasRenderingContext2D,
  p: MastilProps,
  v: Vista,
  t: number,
  quieto: boolean,
) {
  const { ancho: W, alto: H } = v;
  const V = VARIANTES[p.variante];
  const nf = v.ultimoTraste - v.primerTraste + 1;
  const T = quieto ? 0 : t;
  x.clearRect(0, 0, W, H);

  // agua
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b3a3d");
  g.addColorStop(1, "#0f2022");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // el mástil: un plano que se aleja
  const borde = (u: number, z: number) => proyectar(u, z, v);
  const esq = [
    borde(-0.03, -0.12),
    borde(1.03, -0.12),
    borde(1.03, 1.1),
    borde(-0.03, 1.1),
  ];
  const gm = x.createLinearGradient(0, esq[2].y, 0, esq[0].y);
  gm.addColorStop(0, "rgba(38,71,74,.55)");
  gm.addColorStop(1, "rgba(47,85,87,.85)");
  x.fillStyle = gm;
  x.beginPath();
  esq.forEach((q, i) => (i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)));
  x.closePath();
  x.fill();
  // canto del mástil (2.5D)
  if (V.canto) {
    x.fillStyle = "rgba(8,18,19,.75)";
    x.beginPath();
    x.moveTo(esq[0].x, esq[0].y);
    x.lineTo(esq[1].x, esq[1].y);
    x.lineTo(esq[1].x, esq[1].y + V.canto * 2.2);
    x.lineTo(esq[0].x, esq[0].y + V.canto * 2.2);
    x.closePath();
    x.fill();
  }

  // marcas de los trastes
  x.fillStyle = "rgba(201,220,218,.22)";
  for (const f of MARCAS) {
    if (f < v.primerTraste || f > v.ultimoTraste) continue;
    for (const z of f == 12 ? [0.3, 0.7] : [0.5]) {
      const q = proyectar(uDeTraste(f, v), z, v);
      x.beginPath();
      x.ellipse(q.x, q.y, 7 * q.escala, 7 * q.escala * V.acostado, 0, 0, 7);
      x.fill();
    }
  }

  // trastes
  for (let f = v.primerTraste; f <= v.ultimoTraste + 1; f++) {
    const u = (f - v.primerTraste) / nf;
    const a = proyectar(u, -0.06, v);
    const b = proyectar(u, 1.06, v);
    x.strokeStyle = f == 0 ? "#e8e2d4" : "rgba(201,220,218,.5)";
    x.lineWidth = f == 0 ? 7 : 1.6;
    x.beginPath();
    x.moveTo(a.x, a.y);
    x.lineTo(b.x, b.y);
    x.stroke();
  }

  // números de traste
  x.fillStyle = "#9db3b1";
  x.textAlign = "center";
  x.font = "600 13px system-ui, sans-serif";
  for (let f = v.primerTraste; f <= v.ultimoTraste; f++) {
    const q = proyectar(uDeTraste(f, v), -0.06, v);
    x.fillText(String(f), q.x, Math.min(H - 6, q.y + 22));
  }

  // toques recientes: ondas, brillo y cuerdas que vibran
  const recientes = p.toques.filter((k) => t - k.t < 1.6);
  const nota = (i: number) => p.notas.find((n) => n.i == i);
  const pos = (i: number) => {
    const n = nota(i);
    return n ? posicionDeNota(n, v) : null;
  };

  for (let cuerda = 1; cuerda <= 6; cuerda++) {
    const z = zDeCuerda(cuerda);
    const vibra =
      p.efectos.onda && !quieto
        ? recientes.filter((k) => nota(k.i)?.s == cuerda)
        : [];
    x.beginPath();
    const N = 90;
    for (let j = 0; j <= N; j++) {
      const u = -0.02 + (j / N) * 1.04;
      const q = proyectar(u, z, v);
      let dy = Math.sin(u * 7 + T * 0.6 + z * 4) * 0.8;
      for (const k of vibra) {
        const e = t - k.t;
        dy += vibracion(u, e, q.escala);
      }
      if (j) x.lineTo(q.x, q.y + dy);
      else x.moveTo(q.x, q.y + dy);
    }
    x.strokeStyle = "#f4efe4";
    x.globalAlpha = 0.85;
    x.lineWidth = (1 + (7 - cuerda) * 0.42) * proyectar(0.5, z, v).escala;
    x.stroke();
    x.globalAlpha = 1;
  }

  dibujarToques(x, {
    toques: recientes,
    pos,
    t,
    acostado: V.acostado,
    onda: p.efectos.onda && !quieto,
    brillo: p.efectos.brillo && !quieto,
  });

  const datos: DatosEnlaces = {
    resoluciones: resoluciones(p.notas, v.primerTraste),
    toques: p.toques,
    sugeridas: p.sugeridas,
    pos,
    radio: radioDisco(v),
    t,
    quieto,
  };
  if (p.enlaces == "clasicos") enlacesClasicos(x, datos);
  else enlacesRenovados(x, datos);
}
