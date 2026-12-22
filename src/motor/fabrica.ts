/*
 * La fábrica de riffs: cambiar una pieza, volver al anterior, editar una
 * nota (más aguda, más grave, en silencio), guardar y borrar riffs.
 * Cambian el riff en el lugar (como la app original, que después lo
 * publica). Portado de la app original.
 */
import type { EdicionNota, Riff } from "@/core";

/** Lo que estos cambios tocan del estado de la app. */
export interface EstadoRiffs {
  riff: Riff | null;
  /** Riffs guardados. */
  /** `t`: cuándo se guardó; `de`: sobre qué canción (desde que se anota). */
  rfs: { n: string; r: Riff; t?: number; de?: string }[];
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

  /**
   * Cambia la nota elegida por otra: a `iv` semitonos de la fundamental del
   * riff, en la cuerda `s`. Vuelve a sonar si estaba en silencio.
   */
  reemplazarNota(iv: number, s: number) {
    return this.editar((o) => {
      delete o.d;
      delete o.mu;
      o.iv = iv;
      o.s = s;
    });
  }

  private editar(f: (o: EdicionNota) => void) {
    const id = this.elegida;
    if (id == null) return false;
    this.cambiar((r) => f((r.ed[id] ??= {})), true);
    return true;
  }

  /** Los nombres ocupados (el de uno recién borrado también, por si se deshace). */
  private usado(n: string) {
    const E = this.estado();
    return [...E.rfs, ...(this.antesDeBorrar ?? [])].some((x) => x.n == n);
  }

  /** "Riff n", con el primer número libre: lo que se propone al guardar. */
  nombreLibre() {
    let i = 1;
    while (this.usado("Riff " + i)) i++;
    return "Riff " + i;
  }

  /**
   * Guarda el riff con ese nombre, o "Riff n" si viene vacío. Si ya hay uno
   * con ese nombre, le agrega un número ("Bajo 2"). Devuelve el nombre.
   */
  guardar(nombre = "", de?: string, cuando = Date.now()) {
    const E = this.estado();
    const base = nombre.trim().slice(0, 40);
    let n = base || this.nombreLibre();
    for (let i = 2; base && this.usado(n); i++) n = `${base} ${i}`;
    E.rfs.push({
      n,
      r: JSON.parse(texto(E.riff)),
      t: cuando,
      ...(de ? { de } : {}),
    });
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
