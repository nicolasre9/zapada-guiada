import { useSyncExternalStore } from "react";

const sinCambios = () => () => {};

/**
 * Un elemento del marcado de la app original donde montar un componente de
 * React (con un portal). Existe recién en el cliente: en el servidor es null.
 */
export const useLugar = (id: string) =>
  useSyncExternalStore(
    sinCambios,
    () => document.getElementById(id),
    () => null,
  );
