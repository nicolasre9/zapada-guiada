import { useSyncExternalStore } from "react";

/** ¿Se cumple la media query? Sigue los cambios de tamaño. En el servidor, no. */
export function useMedia(consulta: string) {
  return useSyncExternalStore(
    (f) => {
      const m = matchMedia(consulta);
      m.addEventListener("change", f);
      return () => m.removeEventListener("change", f);
    },
    () => matchMedia(consulta).matches,
    () => false,
  );
}
