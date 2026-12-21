import { cn } from "@/lib/utils";

/** "Mimadd9" en sus partes: la raíz (con la m de menor) y lo que se agrega. */
export function partesDelAcorde(nombre: string): [raiz: string, resto: string] {
  // la m de "maj7" no es de menor
  const m = nombre.match(
    /^((?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])[#b]?(?:m(?!aj))?)(.*)$/,
  );
  return m ? [m[1], m[2]] : [nombre, ""];
}

/**
 * El nombre de un acorde, con lo agregado (7, add9, maj7…) más chico y un
 * poco separado: "Mimadd9" todo junto cuesta leerlo. El texto sigue siendo el
 * mismo para copiarlo o para un lector de pantalla.
 */
export function Acorde({
  nombre,
  className = "text-[0.85em]",
}: {
  nombre: string;
  /** El tamaño de lo agregado. */
  className?: string;
}) {
  const [raiz, resto] = partesDelAcorde(nombre);
  return (
    <>
      {raiz}
      {resto && <span className={cn("ml-[0.14em]", className)}>{resto}</span>}
    </>
  );
}
