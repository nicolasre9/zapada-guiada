"use client";

/*
 * El contenido del panel de Ayuda: qué se hace en el modo actual, qué dice
 * cada punto del mapa y las técnicas.
 */
import { useEffect, useRef } from "react";

import {
  Cuerpo,
  Nota,
  Pestanas,
  Seccion,
  Subtitulo,
} from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";

import {
  ATAJOS,
  AYUDA_MODOS,
  AYUDA_TECNICAS,
  SENALES,
  TIPOS_DE_NOTA,
} from "./textos";

const PESTANAS = [
  ["modo", "Este modo"],
  ["mapa", "El mapa"],
  ["tec", "Técnicas"],
] as const;

type Pestana = (typeof PESTANAS)[number][0];
const esPestana = (v: string): v is Pestana => PESTANAS.some(([k]) => k == v);

export function PanelAyuda() {
  const guardada = useZapada((s) => s.ay);
  const ay: Pestana = esPestana(guardada) ? guardada : "modo";
  const cuerpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cuerpo.current?.scrollTo({ top: 0 });
  }, [ay]);
  return (
    <>
      <Pestanas
        etiqueta="Secciones de la ayuda"
        valor={ay}
        opciones={PESTANAS}
        onCambio={(v) => cambiar({ ay: v })}
      />
      <Cuerpo ref={cuerpo}>
        {ay == "modo" && <EsteModo />}
        {ay == "mapa" && <ElMapa />}
        {ay == "tec" && <Tecnicas />}
      </Cuerpo>
    </>
  );
}

/** Viñetas, con aire entre punto y punto. */
const LISTA = "list-disc pl-5 [&>li+li]:mt-2.25";

/** Texto fijo de la app con <b> para resaltar. */
const Rico = ({ html }: { html: string }) => (
  <span dangerouslySetInnerHTML={{ __html: html }} />
);

function EsteModo() {
  const modo = useZapada((s) => s.mode);
  const { titulo, intro, pasos } = AYUDA_MODOS[modo];
  return (
    <>
      <Seccion>
        <Subtitulo>{titulo}</Subtitulo>
        <p>{intro}</p>
        <ul className={LISTA}>
          {pasos.map((x) => (
            <li key={x}>
              <Rico html={x} />
            </li>
          ))}
        </ul>
      </Seccion>
      <Seccion>
        <Subtitulo>Con el teclado</Subtitulo>
        <ul className={LISTA}>
          {ATAJOS.map(([tecla, que]) => (
            <li key={tecla}>
              <b>{tecla}:</b> {que}
            </li>
          ))}
        </ul>
      </Seccion>
    </>
  );
}

function ElMapa() {
  return (
    <>
      <Seccion>
        <Subtitulo>Qué te dice cada nota</Subtitulo>
        <Nota>Tocá una para escucharla sobre el acorde.</Nota>
        <div id="kinds" className="grid gap-2">
          {TIPOS_DE_NOTA.map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => acciones.oirTipo(t.k)}
              className="block w-full rounded-[14px] bg-field px-3.5 py-3 text-start text-[15px] leading-snug font-normal transition-colors hover:bg-field/75"
            >
              <b className="mb-0.75 flex items-center gap-2 text-[17px] font-semibold">
                <i
                  className="size-4.5 flex-none rounded-full"
                  style={t.punto}
                />
                {t.nombre}
              </b>
              {t.texto}
            </button>
          ))}
        </div>
      </Seccion>
      <Seccion>
        <Subtitulo>Otras señales</Subtitulo>
        <ul className={LISTA}>
          {SENALES.map(([n, t]) => (
            <li key={n}>
              <b>{n}:</b> {t}
            </li>
          ))}
        </ul>
      </Seccion>
    </>
  );
}

function Tecnicas() {
  return (
    <Seccion>
      <Nota>Cada botón toca primero sin la técnica y después con ella.</Nota>
      <div id="tl" className="grid gap-5.5">
        {AYUDA_TECNICAS.map((t) => (
          <div
            key={t.k}
            className="grid gap-2 [div+&]:border-t [div+&]:border-line [div+&]:pt-4.5"
          >
            <Subtitulo>{t.nombre}</Subtitulo>
            <svg
              viewBox="0 0 150 54"
              aria-hidden="true"
              className="block h-[54px] w-[170px]"
            >
              <line x1="0" x2="150" y1="30" y2="30" stroke="#7f9ea0" />
              <g className="fill-white text-xl font-bold" textAnchor="middle">
                <rect x="27" y="18" width="22" height="24" fill="var(--deep)" />
                <text x="38" y="37">
                  {t.antes}
                </text>
                {t.despues && (
                  <>
                    <rect
                      x="101"
                      y="18"
                      width="22"
                      height="24"
                      fill="var(--deep)"
                    />
                    <text x="112" y="37">
                      {t.despues}
                    </text>
                  </>
                )}
              </g>
              <path
                d={t.trazo}
                fill="none"
                stroke="var(--moon)"
                strokeWidth={2.4}
              />
            </svg>
            <p className="text-[15px]">{t.texto}</p>
            <Button
              type="button"
              variant="campo"
              size="pildora"
              onClick={() => acciones.oirTecnica(t.k)}
            >
              Escuchar la diferencia
            </Button>
          </div>
        ))}
      </div>
    </Seccion>
  );
}
