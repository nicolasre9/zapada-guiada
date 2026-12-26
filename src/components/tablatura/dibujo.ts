/*
 * Geometría de la tablatura: dónde va cada línea, número y marca. Es un port
 * del dibujo de la app original, sin DOM, para poder probarlo.
 */
import type { NotaTab } from "@/estado/tablatura";

export const ALTO = 142;

/** Media caja de una nota: más ancha si el traste tiene dos cifras. */
const media = (e: NotaTab) =>
  Math.max(e.f, ...(e.j ?? []).map((n) => n.f)) > 9 ? 11 : 8;

/** Ancho para que las notas no se pisen (al menos el del contenedor). */
export function anchoDe(notas: NotaTab[], contenedor: number, oido: boolean) {
  if (oido) return contenedor;
  const pegadas = Math.max(
    0,
    ...notas.map((e, k) =>
      k ? (media(e) + media(notas[k - 1]) + 2.5) / (e.b - notas[k - 1].b) : 0,
    ),
  );
  return Math.round(Math.max(contenedor, Math.min(1100, 26 + 32 * pegadas)));
}

/** Onda del vibrato. */
export const onda = (x: number, y: number, w: number) => {
  let d = `M${x} ${y}`;
  for (let i = 0; i < Math.max(2, Math.floor(w / 7)); i++)
    d += `q3.5 ${i % 2 ? 6 : -6} 7 0`;
  return d;
};

export interface Caja {
  x: number;
  y: number;
  w: number;
  rx: number;
  texto: string | number;
  /** Altura del texto dentro de la caja. */
  ty: number;
}

export interface NotaDibujada {
  k: number;
  x: number;
  clase: string;
  id?: number;
  /** Cómo se nombra para lectores de pantalla (riffs, que se editan). */
  nombre?: string;
  /** Zona para elegirla (riffs). */
  zona: { x: number; w: number } | null;
  cajas: Caja[];
}

export interface Marca {
  d: string;
  punteada?: boolean;
}

export interface Rotulo {
  x: number;
  y: number;
  texto: string;
}

export interface Dibujo {
  ancho: number;
  cuerdas: number[];
  barras: number[];
  cuentas: Rotulo[];
  notas: NotaDibujada[];
  marcas: Marca[];
  rotulos: Rotulo[];
}

export function dibujar(
  notas: NotaTab[],
  ancho: number,
  o: { riff: boolean; oido: boolean; seleccionada: number | null },
): Dibujo {
  const w = ancho;
  const X = (b: number) => 16 + (b * (w - 26)) / 32;
  const L = (s: number) => 34 + (s - 1) * 16;
  const r: Dibujo = {
    ancho: w,
    cuerdas: [1, 2, 3, 4, 5, 6].map(L),
    barras: [0, 16, 32].map((b) => (b == 32 ? w - 1 : b ? X(b) - 12 : 1)),
    cuentas: [0, 4, 8, 12, 16, 20, 24, 28].map((b) => ({
      x: X(b),
      y: 138,
      texto: String(((b / 4) % 4) + 1),
    })),
    notas: [],
    marcas: [],
    rotulos: [],
  };
  if (o.oido) return r;
  const conPM = (z?: NotaTab) => !!z && !!z.pm && !z.mu;

  notas.forEach((e, k) => {
    const x = X(e.b);
    const y = L(e.s);
    const q = notas[k - 1];
    const xe = X(e.b + e.d) - 12;
    const bw = media(e);

    if (o.riff) {
      const sx: [number, number][] = e.pc
        ? (
            [
              [0, e.f],
              [1, e.f + (e.q5 ?? 0) - 5],
              [2, e.f + (e.s == 4 || e.s == 3 ? 3 : 2)],
            ] as [number, number][]
          ).filter(([a]) => e.s - a > 0)
        : [[0, e.f]];
      const zw = Math.max(bw, 11);
      r.notas.push({
        k,
        x,
        id: e.id,
        nombre: e.mu
          ? `Nota ${k + 1}, apagada`
          : `Nota ${k + 1}: ${e.pc ? "quinta desde la " : ""}${e.s}ª cuerda, traste ${e.f}`,
        clase: [e.mu && "mu", e.id == o.seleccionada && "se"]
          .filter(Boolean)
          .join(" "),
        zona: { x: x - zw, w: zw * 2 },
        cajas: sx.map(([a, f]) => ({
          x: x - bw,
          y: L(e.s - a) - 9,
          w: bw * 2,
          rx: 4,
          texto: e.mu ? "·" : f,
          ty: L(e.s - a) + 5.5,
        })),
      });
      if (conPM(e) && !conPM(q)) {
        let j = k;
        while (conPM(notas[j + 1])) j++;
        r.rotulos.push({ x, y: 22, texto: "PM" });
        if (j > k)
          r.marcas.push({
            d: `M${x + 14} 18H${X(notas[j].b) + 8}v5`,
            punteada: true,
          });
      }
    } else {
      r.notas.push({
        k,
        x,
        clase: "",
        zona: null,
        cajas: [e, ...(e.j ?? [])].map((n) => ({
          x: x - bw,
          y: L(n.s) - 9,
          w: bw * 2,
          rx: Math.min(5, bw / 2),
          texto: n.f,
          ty: L(n.s) + 5.5,
        })),
      });
    }

    if (e.t && q) {
      const a = X(q.b) + 9;
      const z = x - 9;
      const m = (a + z) / 2;
      if (e.t == "s") {
        const sube = q.f < e.f;
        r.marcas.push({
          d: `M${a + 1} ${y + (sube ? 5 : -5)}L${z - 1} ${y + (sube ? -5 : 5)}`,
        });
      } else {
        r.marcas.push({
          d: `M${a - 5} ${y - 10}Q${m} ${y - 20} ${z + 5} ${y - 10}`,
        });
        r.rotulos.push({ x: m, y: y - 17, texto: e.t });
      }
    }
    if (e.x == "b") {
      // una flecha por cada cuerda que se estira
      for (const n of [e, ...(e.j ?? []).filter((n) => n.b)]) {
        const y = L(n.s);
        r.marcas.push({
          d: `M${x + 10} ${y}C${x + 24} ${y} ${x + 26} ${y - 6} ${x + 26} ${y - 17}M${x + 21} ${y - 13}l5 -6l5 6`,
        });
      }
      r.rotulos.push({ x: x + 56, y: y - 9, texto: "1 tono" });
    }
    if (e.x == "v") {
      if (!notas[k + 1]?.t && xe - x > 26)
        r.marcas.push({ d: onda(x + 12, y, Math.min(70, xe - x - 12)) });
      else r.marcas.push({ d: onda(x + 12, y + 9, 14) });
    }
  });
  return r;
}
