/** Duración de una semicorchea en segundos. */
export const semicorchea = (bpm: number) => 15 / bpm;

/**
 * Posición con balanceo (swing): en cada tiempo, la segunda corchea llega
 * tarde, en el último tercio. b se mide en semicorcheas; las posiciones que
 * no caen justo en una semicorchea no se mueven.
 */
export function conSwing(b: number): number {
  if (Math.abs(b - Math.round(b)) > 0.01) return b;
  const i = Math.round(b);
  const x = ((i % 4) + 4) % 4;
  return i - x + (x < 2 ? (x * 4) / 3 : 8 / 3 + ((x - 2) * 2) / 3);
}
