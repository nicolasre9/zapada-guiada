"use client";

import { Nota } from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import { acciones } from "@/estado/puente";
import { useRegistro } from "@/estado/registro";
import { useToma } from "@/estado/toma";

import { detalleDeToma } from "./textos";

/** Lo de antes que quedó sin guardar: por si te arrepentiste. */
export function SinGuardar() {
  const anteriores = useRegistro((s) => s.anteriores);
  const suena = useToma((s) => s.suena);
  if (!anteriores.length) return null;
  return (
    <section aria-labelledby="tm-sin" className="mt-3">
      <h3 id="tm-sin" className="text-[17px] font-semibold">
        Sin guardar
      </h3>
      <Nota>Lo último que tocaste antes. Se pierde al cerrar la página.</Nota>
      <ul className="mt-1">
        {anteriores.map((t) => {
          const hora = new Date(t.creada).toLocaleTimeString("es-AR", {
            hour: "2-digit",
            minute: "2-digit",
          });
          return (
            <li
              key={t.id}
              className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line py-2"
            >
              <div className="min-w-0 flex-1">
                <b className="block truncate">
                  {t.n}, {hora}
                </b>
                <span className="text-[15px] text-soft">
                  {detalleDeToma(t)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="campo"
                  size="pildora"
                  aria-label={`${suena == t.id ? "Parar" : "Escuchar"} ${t.n}, ${hora}`}
                  onClick={() =>
                    suena == t.id
                      ? acciones.pararToma()
                      : acciones.escucharToma(t.id, false)
                  }
                >
                  {suena == t.id ? "Parar" : "Escuchar"}
                </Button>
                <Button
                  type="button"
                  variant="campo"
                  size="pildora"
                  aria-label={`Guardar ${t.n}, ${hora}`}
                  onClick={() => acciones.guardarRegistro(t.id)}
                >
                  Guardar
                </Button>
                <Button
                  type="button"
                  variant="borde"
                  size="pildora"
                  aria-label={`Descartar ${t.n}, ${hora}`}
                  onClick={() => acciones.descartarRegistro(t.id)}
                >
                  Descartar
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
