"use client";

/*
 * La leyenda del mapa, arriba del mástil: reposo, color y tensión. Al pasar
 * el mouse o enfocar un tipo se apagan las demás notas; al tocarlo suena un
 * ejemplo sobre el acorde y se quedan resaltadas un momento. Se puede ocultar
 * (se recuerda) y volver a mostrar en Ajustes > Notas.
 */
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { TIPOS_DE_NOTA } from "@/components/ayuda/textos";
import { tiendaMastil } from "@/estado/mastil";
import { textoDe } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar } from "@/estado/zapada";

type Tipo = (typeof TIPOS_DE_NOTA)[number]["k"];

/** Lo que pide cada tipo, en dos palabras. La tensión no es un error. */
const PARA: Record<Tipo, string> = {
  r: "para cerrar",
  c: "flota",
  t: "pide resolver",
};

/** Cuánto queda resaltado un tipo después de tocarlo, en ms. */
const RESALTADO = 2500;

export function Leyenda() {
  const [encima, setEncima] = useState<Tipo | null>(null);
  const [tocado, setTocado] = useState<Tipo | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  // lo último que se tocó manda sobre lo que está bajo el mouse o enfocado
  const resalta = tocado ?? encima;
  useEffect(() => {
    tiendaMastil.setState({ resalta });
  }, [resalta]);
  useEffect(
    () => () => {
      clearTimeout(reloj.current);
      tiendaMastil.setState({ resalta: null });
    },
    [],
  );
  const tocar = (k: Tipo) => {
    acciones.oirTipo(k);
    setTocado(k);
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setTocado(null), RESALTADO);
  };
  return (
    <div
      id="ley"
      role="group"
      aria-label="Qué te dice cada nota: tocá uno para escucharlo"
      className="pointer-events-auto flex flex-wrap items-center gap-1.5"
    >
      {TIPOS_DE_NOTA.map((t) => (
        <button
          key={t.k}
          type="button"
          title={t.texto}
          className="inline-flex min-h-9 items-center gap-2 rounded-full bg-deep/80 py-1 pr-3.5 pl-2.5 text-[15px] leading-tight text-ink transition-colors hover:bg-field focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white max-[620px]:min-h-8 max-[620px]:pr-3 max-[620px]:text-sm"
          onPointerEnter={(e) => e.pointerType == "mouse" && setEncima(t.k)}
          onPointerLeave={() => setEncima(null)}
          onFocus={(e) =>
            e.currentTarget.matches(":focus-visible") && setEncima(t.k)
          }
          onBlur={() => setEncima(null)}
          onClick={() => tocar(t.k)}
        >
          <i
            aria-hidden
            className="size-3.5 flex-none rounded-full"
            style={t.punto}
          />
          {/* apilados, así al lado entra una tarjeta (ver tarjeta.ts) */}
          <span className="flex flex-col items-start leading-[1.15] whitespace-nowrap apaisada:flex-row apaisada:gap-2">
            <b className="font-semibold">{t.nombre}</b>
            <span className="text-sm text-ink/75 max-[900px]:hidden">
              {PARA[t.k]}
            </span>
          </span>
        </button>
      ))}
      <button
        type="button"
        aria-label="Ocultar la leyenda"
        title="Ocultar la leyenda"
        className="inline-flex size-9 items-center justify-center rounded-full bg-transparent p-0 text-ink/70 transition-colors hover:bg-deep/80 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white max-[620px]:size-8"
        onClick={() => {
          cambiar({ ley: false });
          textoDe("titulo").textContent = "Leyenda oculta";
          textoDe("texto").textContent =
            "Para volver a verla: Ajustes > Notas. Los tipos de nota también están en Ayuda > El mapa.";
        }}
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
