"use client";

/*
 * El contenido del panel de Ayuda: qué se hace en el modo actual, qué dice
 * cada punto del mapa y las técnicas. Usa las clases de la app original.
 */
import { useEffect, useRef } from "react";

import { Segmentado } from "@/components/ajustes/controles";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";

import { AYUDA_MODOS, AYUDA_TECNICAS, SENALES, TIPOS_DE_NOTA } from "./textos";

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
      <Segmentado
        etiqueta="Secciones de la ayuda"
        valor={ay}
        opciones={PESTANAS}
        onCambio={(v) => cambiar({ ay: v })}
      />
      <div className="bd" ref={cuerpo}>
        {ay == "modo" && <EsteModo />}
        {ay == "mapa" && <ElMapa />}
        {ay == "tec" && <Tecnicas />}
      </div>
    </>
  );
}

/** Texto fijo de la app con <b> para resaltar. */
const Rico = ({ html }: { html: string }) => (
  <span dangerouslySetInnerHTML={{ __html: html }} />
);

function EsteModo() {
  const modo = useZapada((s) => s.mode);
  const { titulo, intro, pasos } = AYUDA_MODOS[modo];
  return (
    <section>
      <h3>{titulo}</h3>
      <p>{intro}</p>
      <ul>
        {pasos.map((x) => (
          <li key={x}>
            <Rico html={x} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ElMapa() {
  return (
    <>
      <section>
        <h3>Qué te dice cada nota</h3>
        <p className="m">Tocá una para escucharla sobre el acorde.</p>
        <div id="kinds">
          {TIPOS_DE_NOTA.map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => acciones.oirTipo(t.k)}
            >
              <b>
                <i style={t.punto} />
                {t.nombre}
              </b>
              {t.texto}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>Otras señales</h3>
        <ul>
          {SENALES.map(([n, t]) => (
            <li key={n}>
              <b>{n}:</b> {t}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Tecnicas() {
  return (
    <section>
      <p className="m" style={{ marginTop: 0 }}>
        Cada botón toca primero sin la técnica y después con ella.
      </p>
      <div id="tl">
        {AYUDA_TECNICAS.map((t) => (
          <div key={t.k}>
            <h3>{t.nombre}</h3>
            <svg viewBox="0 0 150 54" aria-hidden="true">
              <line x1="0" x2="150" y1="30" y2="30" />
              <rect x="27" y="18" width="22" height="24" />
              <text x="38" y="37">
                {t.antes}
              </text>
              {t.despues && (
                <>
                  <rect x="101" y="18" width="22" height="24" />
                  <text x="112" y="37">
                    {t.despues}
                  </text>
                </>
              )}
              <path d={t.trazo} />
            </svg>
            <p>{t.texto}</p>
            <button type="button" onClick={() => acciones.oirTecnica(t.k)}>
              Escuchar la diferencia
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
