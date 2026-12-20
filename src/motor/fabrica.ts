/*
 * La fábrica de riffs: cambiar una pieza, volver al anterior, editar una
 * nota (más aguda, más grave, en silencio), guardar y borrar riffs.
 * Cambian el riff en el lugar (como la app original, que después lo
 * publica). Portado de la app original.
 */
import type { Riff } from "@/core";

/** Lo que estos cambios tocan del estado de la app. */
export interface EstadoRiffs {
  riff: Riff | null;
  /** Riffs guardados. */
  rfs: { n: string; r: Riff }[];
}

/** Cuántos riffs anteriores se recuerdan. */
const MEMORIA = 30;

const texto = (r: Riff | null) => JSON.stringify(r);

export class EditorDeRiff {
  /** Los riffs anteriores, como texto. */
  private anteriores: string[] = [];
  /** La nota elegida para editar (su id en el plano), o null. */
  elegida: number | null = null;

  constructor(private estado: () => EstadoRiffs) {}

  get hayAnterior() {
    return this.anteriores.length > 0;
  }

  private recordar() {
    this.anteriores.push(texto(this.estado().riff));
    if (this.anteriores.length > MEMORIA) this.anteriores.shift();
  }

  /**
   * Cambia el riff. Salvo que se diga lo contrario, un cambio de pieza
   * borra las ediciones de notas (ya no son las mismas notas).
   */
  cambiar(f: (r: Riff) => void, conservarEdiciones = false) {
    this.recordar();
    const r = this.estado().riff!;
    f(r);
    if (!conservarEdiciones) {
      r.ed = {};
      this.elegida = null;
    }
  }

  /** Vuelve al riff anterior. Devuelve si había. */
  volver() {
    const r = this.anteriores.pop();
    if (r == null) return false;
    this.estado().riff = JSON.parse(r);
    this.elegida = null;
    return true;
  }

  /** Elige una nota, o la suelta si ya estaba elegida. */
  elegir(id: number) {
    this.elegida = this.elegida == id ? null : id;
  }

  /** Mueve la nota elegida un escalón (+1 más aguda, -1 más grave), hasta 8. */
  moverNota(paso: number) {
    this.editar((o) => {
      o.d = Math.max(-8, Math.min(8, (o.d || 0) + paso));
    });
  }

  /** Silencia la nota elegida, o la vuelve a hacer sonar. */
  silenciarNota() {
    this.editar((o) => {
      o.mu = o.mu ? 0 : 1;
    });
  }

  private editar(f: (o: { d?: number; mu?: number }) => void) {
    const id = this.elegida;
    if (id == null) return false;
    this.cambiar((r) => f((r.ed[id] ??= {})), true);
    return true;
  }

  /** Guarda el riff como "Riff n" (el primer número libre). Devuelve el nombre. */
  guardar() {
    const E = this.estado();
    let i = 1;
    // (el de uno recién borrado tampoco, por si se deshace)
    const usados = [...E.rfs, ...(this.antesDeBorrar ?? [])];
    while (usados.some((x) => x.n == "Riff " + i)) i++;
    const n = "Riff " + i;
    E.rfs.push({ n, r: JSON.parse(texto(E.riff)) });
    return n;
  }

  /** Abre un riff guardado (el actual queda como anterior). Devuelve si existía. */
  abrirGuardado(i: number) {
    const E = this.estado();
    const x = E.rfs[i];
    if (!x) return false;
    this.recordar();
    E.riff = JSON.parse(JSON.stringify(x.r));
    this.elegida = null;
    return true;
  }

  /** Los guardados como estaban antes del último borrado, o null. */
  private antesDeBorrar: EstadoRiffs["rfs"] | null = null;

  /** Borra de los guardados los iguales al riff actual. */
  borrarGuardado() {
    const E = this.estado();
    this.antesDeBorrar = E.rfs;
    const actual = texto(E.riff);
    E.rfs = E.rfs.filter((x) => texto(x.r) != actual);
  }

  /**
   * Devuelve a la lista lo último que se borró, en su lugar; los guardados
   * después quedan al final. Devuelve si había algo.
   */
  deshacerBorrado() {
    const antes = this.antesDeBorrar;
    if (!antes) return false;
    const E = this.estado();
    E.rfs = [...antes, ...E.rfs.filter((x) => !antes.some((y) => y.n == x.n))];
    this.antesDeBorrar = null;
    return true;
  }
}
