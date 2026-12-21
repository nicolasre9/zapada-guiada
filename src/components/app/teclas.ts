/*
 * Los atajos de teclado, para practicar con la guitarra en las manos: una
 * letra por acción, sin modificadores. No actúan al escribir en un campo,
 * con un panel abierto ni dentro del editor de tomas, que tiene los suyos
 * (src/components/toma/teclado.ts). La barra espaciadora, Empezar y Parar,
 * la maneja la sesión (src/motor/sesion.ts).
 */

export type Atajo =
  | "otra"
  | "ejemplo"
  | "repetir"
  | "lento"
  | "rapido"
  | "metronomo"
  | "guardar"
  | "tablatura"
  | "concentracion"
  | "ayuda"
  | "salir";

const TECLAS: Partial<Record<string, Atajo>> = {
  n: "otra",
  e: "ejemplo",
  r: "repetir",
  "-": "lento",
  "+": "rapido",
  "=": "rapido",
  m: "metronomo",
  g: "guardar",
  t: "tablatura",
  c: "concentracion",
  "?": "ayuda",
  Escape: "salir",
};

export interface TeclaPulsada {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

/** El atajo de una tecla, o null (con Ctrl, Alt o Cmd, ninguno). */
export function atajoDe(e: TeclaPulsada): Atajo | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null;
  const key = e.key.length == 1 ? e.key.toLowerCase() : e.key;
  return TECLAS[key] ?? null;
}

/** Donde se escribe: ahí el espacio es un espacio. */
const PARA_ESCRIBIR =
  "input,textarea,select,[contenteditable]:not([contenteditable=false])";
/** Lo que se aprieta: con el foco de teclado, el espacio lo activa. */
const PARA_APRETAR = "button,summary,[role=button]";

/**
 * ¿La barra espaciadora es de la banda (Empezar y Parar), estando el foco en
 * `en`? Sí, salvo al escribir y en un botón al que se llegó con el teclado,
 * que se activa con el espacio como siempre. Un botón enfocado por un clic o
 * un toque (lleva `data-con-puntero`, ver marcarConPuntero) no se queda con
 * el espacio: después de apretar Otra consigna con el mouse, el espacio para
 * la banda. (`:focus-visible` no sirve: Chrome lo prende al apretar la tecla.)
 */
export function espacioDeLaBanda(en: Pick<Element, "matches">): boolean {
  if (en.matches(PARA_ESCRIBIR)) return false;
  if (!en.matches(PARA_APRETAR)) return true;
  return en.matches("[data-con-puntero]");
}

/**
 * Marca con `data-con-puntero` el botón que se aprieta con el mouse o el
 * dedo, hasta que pierde el foco. Se llama una vez, al arrancar la sesión.
 */
export function marcarConPuntero(raiz: Document) {
  let apretado: Element | null = null;
  raiz.addEventListener(
    "pointerdown",
    (e) => {
      const b =
        e.target instanceof Element ? e.target.closest(PARA_APRETAR) : null;
      apretado = b;
      if (!(b instanceof HTMLElement) || "conPuntero" in b.dataset) return;
      b.dataset.conPuntero = "";
      b.addEventListener("blur", () => delete b.dataset.conPuntero, {
        once: true,
      });
    },
    true,
  );
  // si el foco llega por otro lado (Tab; en Safari un clic no enfoca el
  // botón), la marca de un clic viejo no vale
  raiz.addEventListener(
    "focusin",
    (e) => {
      const b = e.target;
      if (b instanceof HTMLElement && b !== apretado)
        delete b.dataset.conPuntero;
      apretado = null;
    },
    true,
  );
}

/** Donde las teclas son para escribir o tienen otro uso: sin atajos. */
export const SIN_ATAJOS =
  "input,textarea,select,[contenteditable]:not([contenteditable=false]),[data-sin-atajos],[data-sin-atajos] *";
