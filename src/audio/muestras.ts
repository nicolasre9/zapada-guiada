/*
 * Muestras grabadas de guitarra y bajo (tonejs-instruments, ver
 * public/audio/CREDITOS.md). Cada instrumento tiene una nota cada pocos
 * semitonos; las demás se tocan acelerando o frenando la más cercana.
 */

export type InstrumentoId = "electrica" | "nylon" | "bajo";

/** Notas grabadas de cada instrumento, con el nombre de archivo (s = sostenido). */
export const MUESTRAS: Record<InstrumentoId, readonly string[]> = {
  electrica: [
    "Cs2",
    "E2",
    "Fs2",
    "A2",
    "C3",
    "Ds3",
    "Fs3",
    "A3",
    "C4",
    "Ds4",
    "Fs4",
    "A4",
    "C5",
    "Ds5",
    "Fs5",
    "A5",
    "C6",
  ],
  nylon: [
    "E2",
    "Gs2",
    "B2",
    "D3",
    "Fs3",
    "A3",
    "Cs4",
    "E4",
    "Gs4",
    "Cs5",
    "E5",
    "A5",
  ],
  bajo: ["E1", "G1", "As1", "Cs2", "E2", "G2", "As2", "Cs3"],
};

const LETRAS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** Nota MIDI de un nombre de archivo: "Cs4" → 61, "E2" → 40. */
export function midiDeNombre(nombre: string): number {
  const m = /^([A-G])(s?)(-?\d)$/.exec(nombre);
  if (!m) throw new Error(`Nombre de muestra inválido: ${nombre}`);
  return 12 * (+m[3] + 1) + LETRAS[m[1]] + (m[2] ? 1 : 0);
}

/** Ruta pública del archivo de una muestra. */
export const rutaMuestra = (instrumento: InstrumentoId, nombre: string) =>
  `/audio/${instrumento}/${nombre}.mp3`;

/**
 * La muestra más cercana a una nota y cuánto hay que acelerarla. Ante un
 * empate prefiere la grabación más grave (acelerar suena mejor que frenar).
 */
export function muestraPara(
  midi: number,
  disponibles: readonly number[],
): { midi: number; velocidad: number } {
  if (!disponibles.length) throw new Error("No hay muestras cargadas");
  let mejor = disponibles[0];
  for (const d of disponibles)
    if (
      Math.abs(d - midi) < Math.abs(mejor - midi) ||
      (Math.abs(d - midi) == Math.abs(mejor - midi) && d < mejor)
    )
      mejor = d;
  return { midi: mejor, velocidad: 2 ** ((midi - mejor) / 12) };
}

/** Frecuencia en Hz de una nota MIDI. */
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Baja las muestras apenas abre la página (sin audio todavía: el navegador no
 * deja arrancarlo sin un gesto), para que al primer toque ya estén en la caché
 * y suenen enseguida. Primero la guitarra eléctrica, que es la que más se usa, y la batería.
 */
export function bajarMuestras() {
  if (typeof fetch != "function") return;
  const bateria = Object.entries(KIT).flatMap(([p, n]) =>
    Array.from({ length: n }, (_, k) => rutaGolpe(p as PiezaKit, k + 1)),
  );
  const tandas = [
    MUESTRAS.electrica.map((n) => rutaMuestra("electrica", n)),
    bateria,
    MUESTRAS.bajo.map((n) => rutaMuestra("bajo", n)),
    MUESTRAS.nylon.map((n) => rutaMuestra("nylon", n)),
  ];
  void tandas.reduce(
    (antes, urls) =>
      antes.then(() =>
        Promise.all(
          urls.map((u) => fetch(u, { priority: "low" }).catch(() => null)),
        ).then(() => undefined),
      ),
    Promise.resolve(),
  );
}

/* ---------- batería ---------- */

/** Piezas de la batería grabada. */
export type PiezaKit =
  "bombo" | "caja" | "hat" | "hatAbierto" | "crash" | "tomAgudo" | "tomGrave";

/**
 * Cuántas capas (de más suave a más fuerte) tiene cada pieza. Son de
 * Virtuosity Drums (CC0, ver public/audio/CREDITOS.md).
 */
export const KIT: Record<PiezaKit, number> = {
  bombo: 4,
  caja: 5,
  hat: 3,
  hatAbierto: 2,
  crash: 2,
  tomAgudo: 2,
  tomGrave: 2,
};

/** Ruta pública de una capa (desde 1) de una pieza. */
export const rutaGolpe = (pieza: PiezaKit, capa: number) =>
  `/audio/bateria/${pieza}${capa}.mp3`;

/** Qué capa (desde 0) usar para una fuerza v (0–1) entre n capas. */
export function capaPara(v: number, n: number) {
  return Math.max(0, Math.min(n - 1, Math.floor(v * n)));
}
