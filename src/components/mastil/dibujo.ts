/*
 * Dibujo en canvas de lo que pasa al tocar (ondas, brillo, cuerda que vibra)
 * y de los enlaces entre notas. Lo usan el mástil de la app y el laboratorio:
 * no sabe de dónde salen las posiciones, solo las pide con `pos`.
 */
import { recorrido, type Funcion, type Toque } from "./enlaces";
import { controlDeArco, enCurva, type Punto } from "./geometria";

export type Pos = (i: number) => Punto | null;

export const COLOR: Record<Funcion, string> = {
  r: "#f7dfc2",
  c: "#8fc0bf",
  t: "#f0826a",
};

export function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Cuánto tiempo (s) dura el efecto de un toque. */
export const DURACION_TOQUE = 1.6;

/**
 * Desplazamiento vertical de una cuerda que vibra porque se tocó hace `edad`
 * segundos. `u` va de 0 a 1 a lo largo del mástil.
 */
export function vibracion(u: number, edad: number, escala: number) {
  if (edad < 0 || edad > DURACION_TOQUE) return 0;
  return (
    Math.sin(Math.PI * Math.min(1, Math.max(0, u))) *
    Math.sin(edad * 70) *
    5 *
    Math.exp(-edad * 3.5) *
    escala
  );
}

/** Ondas que se expanden y brillo del color de la función, en cada toque reciente. */
export function dibujarToques(
  x: CanvasRenderingContext2D,
  o: {
    toques: readonly Toque[];
    pos: Pos;
    t: number;
    /** Alto de la elipse respecto de su ancho (1 = círculo). */
    acostado: number;
    onda: boolean;
    brillo: boolean;
  },
) {
  for (const k of o.toques) {
    const e = o.t - k.t;
    if (e < 0 || e > DURACION_TOQUE) continue;
    const q = o.pos(k.i);
    if (!q) continue;
    const col = COLOR[k.tipo];
    if (o.onda)
      for (const retraso of [0, 0.18]) {
        const a = e - retraso;
        if (a < 0 || a > 1.2) continue;
        const rad = (14 + a * 95) * q.escala;
        x.strokeStyle = rgba(col, (1 - a / 1.2) * 0.7);
        x.lineWidth = 2.2 * q.escala * (1 - a / 1.4);
        x.beginPath();
        x.ellipse(q.x, q.y, rad, rad * Math.min(0.62, o.acostado), 0, 0, 7);
        x.stroke();
      }
    if (o.brillo && e < 1) {
      const R = 70 * q.escala;
      const gr = x.createRadialGradient(q.x, q.y, 0, q.x, q.y, R);
      gr.addColorStop(0, rgba(col, 0.55 * (1 - e)));
      gr.addColorStop(1, rgba(col, 0));
      x.fillStyle = gr;
      x.beginPath();
      x.ellipse(q.x, q.y, R, R * Math.max(0.6, o.acostado), 0, 0, 7);
      x.fill();
    }
  }
}

function flecha(
  x: CanvasRenderingContext2D,
  de: { x: number; y: number },
  a: { x: number; y: number },
  largo: number,
) {
  const ang = Math.atan2(a.y - de.y, a.x - de.x);
  x.beginPath();
  x.moveTo(
    a.x - largo * Math.cos(ang - 0.5),
    a.y - largo * Math.sin(ang - 0.5),
  );
  x.lineTo(a.x, a.y);
  x.lineTo(
    a.x - largo * Math.cos(ang + 0.5),
    a.y - largo * Math.sin(ang + 0.5),
  );
  x.stroke();
}

export interface DatosEnlaces {
  /** Cada tensión y la nota donde resuelve. */
  resoluciones: readonly { de: number; a: number }[];
  /** Últimas notas tocadas, de la más vieja a la más nueva. */
  toques: readonly Toque[];
  /** Notas que conviene tocar después de la última. */
  sugeridas: readonly number[];
  pos: Pos;
  /** Radio de un disco a escala 1. */
  radio: number;
  t: number;
  quieto: boolean;
}

/** Como en la app original: flechas rectas de tensión y arcos color luna. */
export function enlacesClasicos(x: CanvasRenderingContext2D, d: DatosEnlaces) {
  x.lineCap = "round";
  x.strokeStyle = "#f0826a";
  x.lineWidth = 3;
  for (const { de, a } of d.resoluciones) {
    const P = d.pos(de);
    const Q = d.pos(a);
    if (!P || !Q) continue;
    const dx = Math.sign(Q.x - P.x);
    const r = d.radio * P.escala + 3;
    const A = { x: P.x + dx * r, y: (P.y + Q.y) / 2 };
    const B = { x: Q.x - dx * (r + 2), y: A.y };
    if ((B.x - A.x) * dx < 6) continue;
    x.beginPath();
    x.moveTo(A.x, A.y);
    x.lineTo(B.x, B.y);
    x.stroke();
    flecha(x, A, B, 7);
  }
  x.strokeStyle = "#f7dfc2";
  for (const tr of recorrido(d.toques, d.t)) {
    const P = d.pos(tr.de);
    const Q = d.pos(tr.a);
    if (!P || !Q) continue;
    x.globalAlpha = tr.vida * 0.9;
    x.lineWidth = 1.5 + 2.5 * tr.vida;
    x.beginPath();
    x.moveTo(P.x, P.y);
    x.quadraticCurveTo((P.x + Q.x) / 2, Math.min(P.y, Q.y) - 22, Q.x, Q.y);
    x.stroke();
  }
  x.globalAlpha = 1;
}

/**
 * Enlaces renovados:
 * - el recorrido es una cinta que se dibuja al tocar, con un cometa que
 *   viaja de una nota a la otra y se tiñe con la función de cada nota;
 * - las tensiones fluyen hacia su resolución, de coral a luna;
 * - de la última nota salen hilos de puntos hacia las sugeridas.
 */
export function enlacesRenovados(x: CanvasRenderingContext2D, d: DatosEnlaces) {
  const { pos, t, quieto } = d;
  x.lineCap = "round";
  const ult = d.toques[d.toques.length - 1];

  // tensión → resolución
  for (const { de, a } of d.resoluciones) {
    const P = pos(de);
    const Q = pos(a);
    if (!P || !Q) continue;
    const activa = ult?.i == de && t - ult.t < 4;
    const r = d.radio * P.escala + 2;
    const dx = Math.sign(Q.x - P.x) || 1;
    const A = { x: P.x + dx * r, y: P.y };
    const B = { x: Q.x - dx * (r + 3), y: Q.y };
    if ((B.x - A.x) * dx < 4) continue;
    const C = controlDeArco(A, B, 0.6);
    const gr = x.createLinearGradient(A.x, A.y, B.x, B.y);
    gr.addColorStop(0, rgba("#f0826a", activa ? 1 : 0.6));
    gr.addColorStop(1, rgba("#f7dfc2", activa ? 1 : 0.55));
    x.strokeStyle = gr;
    x.lineWidth = (activa ? 3 : 2.2) * P.escala;
    x.setLineDash([2, 7]);
    x.lineDashOffset = quieto ? 0 : -t * 24;
    x.beginPath();
    x.moveTo(A.x, A.y);
    x.quadraticCurveTo(C.x, C.y, B.x, B.y);
    x.stroke();
    x.setLineDash([]);
    const fin = enCurva(A, C, B, 0.86);
    x.lineWidth = 2.2 * P.escala;
    flecha(x, fin, B, 6 * P.escala);
  }

  // recorrido
  for (const tr of recorrido(d.toques, t)) {
    const P = pos(tr.de);
    const Q = pos(tr.a);
    if (!P || !Q) continue;
    const C = controlDeArco(P, Q);
    const de = d.toques.find((k) => k.i == tr.de);
    const a = d.toques.findLast((k) => k.i == tr.a);
    const llegada = quieto ? 1 : Math.min(1, tr.edad / 0.32);
    const gr = x.createLinearGradient(P.x, P.y, Q.x, Q.y);
    gr.addColorStop(0, rgba(COLOR[de?.tipo ?? "c"], tr.vida * 0.35));
    gr.addColorStop(1, rgba(COLOR[a?.tipo ?? "r"], tr.vida * 0.95));
    x.strokeStyle = gr;
    x.lineWidth = (1.2 + 3.2 * tr.vida) * ((P.escala + Q.escala) / 2);
    x.shadowColor = rgba(COLOR[a?.tipo ?? "r"], 0.6 * tr.vida);
    x.shadowBlur = tr.ultimo ? 12 : 4;
    x.beginPath();
    x.moveTo(P.x, P.y);
    const pasos = 24;
    for (let j = 1; j <= pasos * llegada; j++) {
      const e = enCurva(P, C, Q, j / pasos);
      x.lineTo(e.x, e.y);
    }
    x.stroke();
    x.shadowBlur = 0;
    // cometa
    if (tr.ultimo && llegada < 1) {
      const e = enCurva(P, C, Q, llegada);
      const R = 9 * Q.escala;
      const gc = x.createRadialGradient(e.x, e.y, 0, e.x, e.y, R);
      gc.addColorStop(0, "rgba(255,255,255,.95)");
      gc.addColorStop(1, rgba(COLOR[a?.tipo ?? "r"], 0));
      x.fillStyle = gc;
      x.beginPath();
      x.arc(e.x, e.y, R, 0, 7);
      x.fill();
    }
  }

  // hilos hacia las sugeridas
  const P = ult && pos(ult.i);
  if (P) {
    const resp = quieto ? 1 : 0.55 + 0.45 * Math.sin(t * 3.4);
    for (const i of d.sugeridas) {
      const Q = pos(i);
      if (!Q) continue;
      const C = controlDeArco(P, Q, -0.35);
      x.strokeStyle = rgba("#8fc0bf", 0.75 * resp);
      x.lineWidth = 2 * Q.escala;
      x.setLineDash([0.1, 9 * Q.escala]);
      x.lineDashOffset = quieto ? 0 : -t * 18;
      x.beginPath();
      x.moveTo(P.x, P.y);
      x.quadraticCurveTo(C.x, C.y, Q.x, Q.y);
      x.stroke();
      x.setLineDash([]);
    }
  }
  x.globalAlpha = 1;
}
