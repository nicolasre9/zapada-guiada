"use client";

/*
 * El contenido del panel de Ajustes: pestañas Banda, Notas, Frases y
 * Guitarra. Lee y cambia el estado de la app (src/estado); lo que todavía
 * hace la app original (cambiar de canción, el micrófono) lo pide por el
 * puente.
 */
import { useEffect, useRef } from "react";

import { VARIANTES } from "@/components/mastil/geometria";
import {
  PARAMETROS_DIFICULTAD,
  dificultad,
  textoDeZonas,
  zonasElegidas,
} from "@/core";
import { enMedidor, useMicrofono } from "@/estado/microfono";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada, type EstadoZapada } from "@/estado/zapada";

import { Casilla, Deslizador, Mezcla, Segmentado } from "./controles";
import {
  ENLACES_TEXTO,
  NIVELES,
  TECNICAS,
  VOLUMENES,
  textoZonas,
  gruposDeTemas,
  textoDelNivel,
  textoDelTema,
  textoDificultad,
} from "./textos";

const PESTANAS = [
  ["banda", "Banda"],
  ["notas", "Notas"],
  ["frases", "Frases"],
  ["guitarra", "Guitarra"],
] as const;
type Pestana = (typeof PESTANAS)[number][0];

export function PanelAjustes() {
  const s = useZapada((x) => x);
  const cuerpo = useRef<HTMLDivElement>(null);
  const pestana = (
    PESTANAS.some(([k]) => k == s.aj) ? s.aj : "banda"
  ) as Pestana;

  useEffect(() => {
    if (cuerpo.current) cuerpo.current.scrollTop = 0;
  }, [pestana]);

  return (
    <>
      <Segmentado
        etiqueta="Secciones de los ajustes"
        valor={pestana}
        opciones={PESTANAS}
        onCambio={(aj) => cambiar({ aj })}
      />
      <div className="bd" ref={cuerpo}>
        {pestana == "banda" && <Banda s={s} />}
        {pestana == "notas" && <Notas s={s} />}
        {pestana == "frases" && <Frases s={s} />}
        {pestana == "guitarra" && <Guitarra s={s} />}
      </div>
    </>
  );
}

type Props = { s: EstadoZapada };

function Banda({ s }: Props) {
  return (
    <>
      <section id="o2">
        <label className="f">
          <span>Canción</span>
          <select
            value={s.song.id}
            onChange={(e) =>
              e.target.value && acciones.elegirTema(e.target.value)
            }
          >
            {!s.song.id && <option value="">{s.song.n}, sin guardar</option>}
            {gruposDeTemas(s.mis).map((g) => (
              <optgroup key={g.nombre} label={g.nombre}>
                {g.temas.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.nombre}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="m">{textoDelTema(s.song)}</p>
        <p className="m">
          Para escribir tus acordes o cambiar el tono, entrá a Canción.
        </p>
        {!!s.song.rf && (
          <div>
            <p className="m">La banda está tocando tu riff.</p>
            <button
              type="button"
              style={{ marginTop: 8 }}
              onClick={() => acciones.sacarRiff()}
            >
              Sacar el riff
            </button>
          </div>
        )}
      </section>
      <section>
        <div className="f" id="inf">
          <span>Intensidad</span>
          <Segmentado
            etiqueta="Intensidad"
            valor={s.int}
            opciones={[
              [0, "Íntima"],
              [1, "Banda"],
              [2, "Explosión"],
              [3, "Va creciendo"],
            ]}
            onCambio={(int) => cambiar({ int })}
          />
        </div>
        <div id="mix">
          <Mezcla
            id="bpm"
            nombre={`Tempo: ${s.bpm}`}
            valor={s.bpm}
            min={40}
            max={180}
            onCambio={(bpm) => cambiar({ bpm })}
          />
          {VOLUMENES.map(([k, n]) => (
            <Mezcla
              key={k}
              id={"v" + k}
              nombre={n}
              valor={s.vol[k]}
              min={0}
              max={100}
              onCambio={(v) => cambiar({ vol: { ...s.vol, [k]: v } })}
            />
          ))}
        </div>
      </section>
      <section>
        <div className="f">
          <span>Sonido de la guitarra de la banda</span>
          <Segmentado
            etiqueta="Sonido de la guitarra de la banda"
            valor={s.snd}
            opciones={[
              ["auto", "La del género"],
              ["limpia", "Limpia"],
              ["crunch", "Con crunch"],
              ["pesada", "Pesada"],
            ]}
            onCambio={(snd) => cambiar({ snd })}
          />
        </div>
        <p className="m">
          Guitarras y bajo grabados:{" "}
          <a
            href="https://github.com/nbrosowsky/tonejs-instruments"
            target="_blank"
            rel="noopener"
            style={{ color: "var(--moon)" }}
          >
            tonejs-instruments
          </a>
          , de Nicholaus Brosowsky (CC BY 3.0). Batería grabada:{" "}
          <a
            href="https://github.com/sfzinstruments/virtuosity_drums"
            target="_blank"
            rel="noopener"
            style={{ color: "var(--moon)" }}
          >
            Virtuosity Drums
          </a>
          , de Versilian Studios y Karoryfer Samples (CC0).
        </p>
      </section>
    </>
  );
}

function Notas({ s }: Props) {
  return (
    <>
      <section>
        <div className="f">
          <span>Cuánto mástil se ve</span>
          <Segmentado
            etiqueta="Cuánto mástil se ve"
            valor={s.ran}
            opciones={[
              ["todo", "Entero, hasta el 17"],
              ["medio", "Trastes 3 a 12"],
            ]}
            onCambio={(ran) => cambiar({ ran })}
          />
        </div>
      </section>
      <section id="lvf">
        <div className="f">
          <span>Cuántas notas</span>
          <Segmentado
            etiqueta="Cuántas notas"
            valor={s.lvl}
            opciones={NIVELES.map((n, i) => [i, n] as const)}
            onCambio={(lvl) => cambiar({ lvl })}
          />
          <p>{textoDelNivel(s.lvl, s.song)}</p>
        </div>
      </section>
      <section>
        <div className="f">
          <span>Qué dicen los puntos</span>
          <Segmentado
            etiqueta="Qué dicen los puntos"
            valor={s.lab}
            opciones={[
              ["nota", "Nota"],
              ["traste", "Traste"],
              ["grado", "Grado"],
            ]}
            onCambio={(lab) => cambiar({ lab })}
          />
        </div>
        <Casilla marcada={s.left} onCambio={(left) => cambiar({ left })}>
          Soy zurdo
        </Casilla>
      </section>
      <section>
        <div className="f">
          <span>Cómo se ve el mástil</span>
          <Segmentado
            etiqueta="Cómo se ve el mástil"
            valor={s.mv}
            opciones={Object.entries(VARIANTES).map(
              ([k, v]) => [k as EstadoZapada["mv"], v.nombre] as const,
            )}
            onCambio={(mv) => cambiar({ mv })}
          />
        </div>
      </section>
      <section>
        <div className="f">
          <span>Enlaces entre notas</span>
          <Segmentado
            etiqueta="Enlaces entre notas"
            valor={s.enl}
            opciones={[
              ["renovados", "Renovados"],
              ["clasicos", "Clásicos"],
            ]}
            onCambio={(enl) => cambiar({ enl })}
          />
          <p>{ENLACES_TEXTO[s.enl]}</p>
        </div>
      </section>
      <section>
        <h3>Al tocar una nota</h3>
        <Casilla
          marcada={s.fx.onda}
          onCambio={(onda) => cambiar({ fx: { ...s.fx, onda } })}
        >
          Onda sobre el mástil y la cuerda que vibra
        </Casilla>
        <Casilla
          marcada={s.fx.salto}
          onCambio={(salto) => cambiar({ fx: { ...s.fx, salto } })}
        >
          El punto salta
        </Casilla>
        <Casilla
          marcada={s.fx.brillo}
          onCambio={(brillo) => cambiar({ fx: { ...s.fx, brillo } })}
        >
          Brillo del color de la nota
        </Casilla>
      </section>
    </>
  );
}

const ZONAS_OPCIONES = [
  ["todo", "Todo el mástil"],
  ["0", "Al aire a 3"],
  ["1", "3 a 6"],
  ["2", "5 a 8"],
  ["3", "7 a 10"],
  ["4", "9 a 12"],
  ["5", "12 a 15"],
  ["6", "14 a 17"],
] as const;

/** Todo el mástil, o una o varias zonas (se prenden y apagan de a una). */
function ElegirZonas({ zona }: { zona: string }) {
  const elegidas = zonasElegidas(zona) ?? [];
  const alternar = (z: number) =>
    cambiar({
      zona: textoDeZonas(
        elegidas.includes(z)
          ? elegidas.filter((x) => x != z)
          : [...elegidas, z],
      ),
    });
  return (
    <div className="seg" role="group" aria-label="Por dónde se mueven">
      {ZONAS_OPCIONES.map(([v, n]) => (
        <button
          key={v}
          type="button"
          aria-pressed={v == "todo" ? zona == "todo" : elegidas.includes(+v)}
          onClick={() =>
            v == "todo" ? cambiar({ zona: "todo" }) : alternar(+v)
          }
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function Frases({ s }: Props) {
  return (
    <>
      <p className="m" style={{ margin: "0 0 18px" }}>
        Vale para Frases y Solo.
      </p>
      <section>
        <div className="f">
          <span>Por dónde se mueven</span>
          <ElegirZonas zona={s.zona} />
          <p>{textoZonas(s.zona)}</p>
        </div>
      </section>
      <section>
        <h3>Dificultad</h3>
        <div>
          <Deslizador
            id="dif"
            nombre="General"
            texto={textoDificultad(s)}
            valor={s.dif}
            min={1}
            max={10}
            onCambio={(dif) => cambiar({ dif, df: dificultad(dif) })}
          />
          {PARAMETROS_DIFICULTAD.map(([k, n, a, b, v]) => (
            <Deslizador
              key={k}
              id={"d" + k}
              nombre={n}
              texto={v[s.df[k]]}
              valor={s.df[k]}
              min={a}
              max={b}
              onCambio={(x) => cambiar({ df: { ...s.df, [k]: x } })}
            />
          ))}
        </div>
        <Casilla id="up" marcada={s.up} onCambio={(up) => cambiar({ up })}>
          Que suba sola, un punto por frase nueva
        </Casilla>
      </section>
      <section>
        <h3>Técnicas que aparecen</h3>
        <div id="tk">
          {TECNICAS.map(([k, n]) => (
            <Casilla
              key={k}
              marcada={!!s.tec[k]}
              onCambio={(x) => cambiar({ tec: { ...s.tec, [k]: x ? 1 : 0 } })}
            >
              {n}
            </Casilla>
          ))}
        </div>
      </section>
      <section>
        <Casilla marcada={s.ear} onCambio={(ear) => cambiar({ ear })}>
          De oído: no mostrar la frase
        </Casilla>
      </section>
    </>
  );
}

function Guitarra({ s }: Props) {
  const m = useMicrofono((x) => x);
  if (!m.puede)
    return (
      <section>
        <p>
          Acá el micrófono está bloqueado. Para que la página escuche tu
          guitarra, abrila en{" "}
          <a
            href="https://zapada-guiada.vercel.app/"
            target="_blank"
            rel="noopener"
            style={{ color: "var(--moon)" }}
          >
            zapada-guiada.vercel.app
          </a>
          .
        </p>
      </section>
    );
  return (
    <>
      <section>
        <button
          type="button"
          style={{ width: "100%" }}
          aria-pressed={m.escuchando}
          onClick={() => acciones.alternarMicrofono()}
        >
          {m.escuchando ? "Dejar de escuchar" : "Escuchar mi guitarra"}
        </button>
        <p className="m" aria-live="polite">
          {m.mensaje}
        </p>
        <Medidor umbral={s.gate} />
        <Deslizador
          id="gate"
          nombre="Ignorar sonidos más bajos que"
          texto={`${s.gate} dB`}
          valor={s.gate}
          min={-66}
          max={-24}
          onCambio={(gate) => cambiar({ gate })}
        />
      </section>
      <section>
        <label className="f" htmlFor="dev">
          <span>Entrada</span>
          <select
            id="dev"
            value={m.actual}
            onChange={(e) => cambiar({ dev: e.target.value })}
          >
            {m.dispositivos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </label>
        <Casilla marcada={s.parl} onCambio={(parl) => cambiar({ parl })}>
          Uso parlantes, no auriculares
        </Casilla>
        <p className="m">
          Con auriculares escucha mucho mejor, porque no se le mezcla la banda.
          Si usás placa de audio, elegila en Entrada.
        </p>
      </section>
    </>
  );
}

/** Nivel de la entrada y el umbral: se actualiza cada 15 ms, aparte del resto. */
function Medidor({ umbral }: { umbral: number }) {
  const nivel = useMicrofono((x) => x.nivel);
  return (
    <div id="mv" aria-hidden>
      <div id="ml" style={{ width: enMedidor(nivel) + "%" }} />
      <i id="mg" style={{ left: enMedidor(umbral) + "%" }} />
    </div>
  );
}
