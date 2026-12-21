"use client";

/*
 * El contenido del panel de Ayuda: qué se hace en el modo actual, qué dice
 * cada punto del mapa y las técnicas.
 */
import { useEffect, useRef, useState } from "react";

import {
  Cuerpo,
  Nota,
  Pestanas,
  Seccion,
  Subtitulo,
} from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import { cerrarPanel, tiendaPantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada, verBienvenida } from "@/estado/zapada";

import { soltarFoco, useTecnicaEnFoco } from "./abrir";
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
  const modo = useZapada((s) => s.mode);
  const ay: Pestana = esPestana(guardada) ? guardada : "modo";
  const foco = useTecnicaEnFoco();
  const cuerpo = useRef<HTMLDivElement>(null);
  // al cambiar de pestaña, arriba de todo
  useEffect(() => {
    cuerpo.current?.scrollTo({ top: 0 });
  }, [ay]);
  // desde la tablatura: directo a la técnica que sonaba (después del de
  // arriba, que corre antes por estar declarado antes)
  useEffect(() => {
    const c = cuerpo.current;
    if (!c || !foco) return;
    const el = ay == "tec" && foco && document.getElementById(`tec-${foco}`);
    if (el)
      c.scrollTo({
        top:
          el.getBoundingClientRect().top -
          c.getBoundingClientRect().top +
          c.scrollTop -
          8,
      });
    soltarFoco();
  }, [ay, foco]);
  return (
    <>
      <Pestanas
        etiqueta="Secciones de la ayuda"
        valor={ay}
        opciones={PESTANAS}
        onCambio={(v) => cambiar({ ay: v })}
      />
      <Cuerpo ref={cuerpo}>
        {ay == "modo" && <EsteModo key={modo} />}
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

/** Los puntos que se ven antes de "Ver todo". */
const CLAVE = 3;

function EsteModo() {
  const modo = useZapada((s) => s.mode);
  const { titulo, intro, pasos } = AYUDA_MODOS[modo];
  // se vuelve a plegar al cambiar de modo (ver la key en PanelAyuda)
  const [todo, setTodo] = useState(false);
  const resto = pasos.length - CLAVE;
  const visibles = todo || resto < 2 ? pasos : pasos.slice(0, CLAVE);
  return (
    <>
      <Seccion>
        <Subtitulo>{titulo}</Subtitulo>
        <p>{intro}</p>
        <ul id="ayuda-pasos" className={LISTA}>
          {visibles.map((x) => (
            <li key={x}>
              <Rico html={x} />
            </li>
          ))}
        </ul>
        {resto >= 2 && (
          <Button
            type="button"
            variant="campo"
            size="pildora"
            className="mt-1"
            aria-expanded={todo}
            aria-controls="ayuda-pasos"
            onClick={() => setTodo(!todo)}
          >
            {todo ? "Ver menos" : `Ver todo (${resto} más)`}
          </Button>
        )}
      </Seccion>
      <Seccion>
        <Subtitulo>¿Por dónde empiezo?</Subtitulo>
        <p>
          La bienvenida te propone cuatro formas de arrancar y una primera
          misión.
        </p>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          className="mt-1"
          onClick={() => {
            // va arriba del mástil y con la banda parada: que se vea
            if (tiendaPantalla.getState().tocar == "Parar") acciones.tocar();
            tiendaPantalla.setState({ foco: false });
            verBienvenida();
            cerrarPanel();
            scrollTo({ top: 0 });
          }}
        >
          Ver la bienvenida
        </Button>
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
            id={`tec-${t.k}`}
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
