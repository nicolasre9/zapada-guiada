"use client";

/*
 * El contenido del panel de Ajustes: pestañas Banda, Notas, Frases y
 * Guitarra. Lee y cambia el estado de la app (src/estado); lo que hace la
 * sesión (cambiar de canción, el micrófono) lo pide por el puente.
 */
import { useEffect, useRef, useState } from "react";

import { VARIANTES } from "@/components/mastil/geometria";
import { Button } from "@/components/ui/button";
import { PARAMETROS_DIFICULTAD, textoDeZonas, zonasElegidas } from "@/core";
import {
  SENSIBILIDADES,
  enMedidor,
  sensibilidadDe,
  tiendaMicrofono,
  useMicrofono,
} from "@/estado/microfono";
import { acciones } from "@/estado/puente";
import { cerrarPanel } from "@/estado/pantalla";
import { TEMPO_MAX, TEMPO_MIN } from "@/components/app/AMano";
import {
  cambiar,
  editarCancion,
  ponerNivel,
  useZapada,
  type EstadoZapada,
} from "@/estado/zapada";

import {
  Campo,
  Casilla,
  Cuerpo,
  Deslizador,
  Desplegable,
  Enlace,
  Mezcla,
  Nota,
  Pestanas,
  Seccion,
  Segmentado,
  Subtitulo,
} from "./controles";
import {
  ENLACES_TEXTO,
  NIVELES,
  PUNTOS_TEXTO,
  RANGOS_TEXTO,
  TECNICAS,
  VOLUMENES,
  textoZonas,
  enNivel,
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
      <Pestanas
        etiqueta="Secciones de los ajustes"
        valor={pestana}
        opciones={PESTANAS}
        onCambio={(aj) => cambiar({ aj })}
      />
      <Cuerpo ref={cuerpo}>
        {pestana == "banda" && <Banda s={s} />}
        {pestana == "notas" && <Notas s={s} />}
        {pestana == "frases" && <Frases s={s} />}
        {pestana == "guitarra" && <Guitarra s={s} />}
      </Cuerpo>
    </>
  );
}

type Props = { s: EstadoZapada };

function Banda({ s }: Props) {
  const solo = s.mode == "solo";
  // en el editor de la canción y en Riffs la guitarra guía no toca
  const conGuia = s.mode != "base" && s.mode != "riff";
  // la canción se elige tocando su nombre, arriba: acá solo se recuerda cuál
  // suena, para la mezcla y el sonido
  return (
    <>
      <Seccion id="o2">
        <Campo titulo="Canción">
          <p className="text-[17px] font-semibold">
            {s.song.n}
            {!s.song.id && ", sin guardar"}
          </p>
        </Campo>
        <Nota>{textoDelTema(s.song, s.nn)}</Nota>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="campo"
            size="pildora"
            aria-haspopup="dialog"
            onClick={() => acciones.cambiarCancion()}
          >
            Elegir otra
          </Button>
          {s.mode != "base" && (
            <Button
              type="button"
              variant="borde"
              size="pildora"
              onClick={() => {
                editarCancion();
                cerrarPanel();
              }}
            >
              Editar canción
            </Button>
          )}
        </div>
        {!!s.song.rf && (
          <div className="space-y-2">
            <Nota>La banda está tocando tu riff.</Nota>
            <Button
              type="button"
              variant="campo"
              size="pildora"
              onClick={() => acciones.sacarRiff()}
            >
              Sacar el riff
            </Button>
          </div>
        )}
      </Seccion>
      <Seccion>
        {!solo && (
          <Campo titulo="Intensidad" id="inf">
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
          </Campo>
        )}
        <div id="mix">
          <Mezcla
            id="bpm"
            nombre={`Tempo: ${s.bpm} BPM`}
            valor={s.bpm}
            min={TEMPO_MIN}
            max={TEMPO_MAX}
            onCambio={(bpm) => cambiar({ bpm })}
          />
          {VOLUMENES.filter(([k]) => conGuia || k != "l").map(([k, n]) => (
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
      </Seccion>
      <Seccion>
        <Campo titulo="Sonido de la guitarra de la banda">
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
        </Campo>
        <Nota>
          Guitarras y bajo grabados:{" "}
          <Enlace href="https://github.com/nbrosowsky/tonejs-instruments">
            tonejs-instruments
          </Enlace>
          , de Nicholaus Brosowsky (CC BY 3.0). Batería grabada:{" "}
          <Enlace href="https://github.com/sfzinstruments/virtuosity_drums">
            Virtuosity Drums
          </Enlace>
          , de Versilian Studios y Karoryfer Samples (CC0).
        </Nota>
      </Seccion>
    </>
  );
}

function Notas({ s }: Props) {
  return (
    <>
      <Seccion>
        <Campo
          titulo="Trastes a la vista"
          ayuda="Lo que se dibuja del mástil. Por dónde se mueven las frases y el solo se elige en Frases."
        >
          <Segmentado
            etiqueta="Trastes a la vista"
            valor={s.ran}
            opciones={RANGOS_TEXTO}
            onCambio={(ran) => cambiar({ ran })}
          />
        </Campo>
      </Seccion>
      {s.mode != "solo" && s.mode != "riff" && (
        <Seccion id="lvf">
          <Campo
            titulo="Notas en el mapa"
            ayuda={
              <>
                {textoDelNivel(s.lvl, s.song, s.nn)} Es un ajuste fino del
                nivel:
                {enNivel(s)
                  ? " al cambiarlo, el nivel queda a medida."
                  : " ahora el nivel está a medida."}
              </>
            }
          >
            <Segmentado
              etiqueta="Notas en el mapa"
              valor={s.lvl}
              opciones={NIVELES.map((n, i) => [i, n] as const)}
              onCambio={(lvl) => cambiar({ lvl })}
            />
          </Campo>
        </Seccion>
      )}
      <Seccion>
        <Campo titulo="Qué dicen los puntos" ayuda={PUNTOS_TEXTO[s.lab]}>
          <Segmentado
            etiqueta="Qué dicen los puntos"
            valor={s.lab}
            opciones={[
              ["nota", "Nota"],
              ["traste", "Traste"],
              ["grado", "Grado"],
              ["dedo", "Dedo"],
            ]}
            onCambio={(lab) => cambiar({ lab })}
          />
        </Campo>
        <Campo
          titulo="Nombres de las notas"
          ayuda={
            s.nn == "c"
              ? "Notas, acordes y tonos en letras: A, Am, A menor."
              : "Notas, acordes y tonos en Do Re Mi: La, Lam, La menor."
          }
        >
          <Segmentado
            id="nn"
            etiqueta="Nombres de las notas"
            valor={s.nn}
            opciones={[
              ["do", "Do Re Mi"],
              ["c", "C D E"],
            ]}
            onCambio={(nn) => cambiar({ nn })}
          />
        </Campo>
        <Casilla marcada={s.ley} onCambio={(ley) => cambiar({ ley })}>
          Leyenda de reposo, color y tensión arriba del mástil
        </Casilla>
        <Casilla marcada={s.cns} onCambio={(cns) => cambiar({ cns })}>
          Consignas arriba del mástil en Libre
        </Casilla>
        <Casilla marcada={s.left} onCambio={(left) => cambiar({ left })}>
          Soy zurdo
        </Casilla>
      </Seccion>
      <Seccion>
        <Campo titulo="Cómo se ve el mástil">
          <Segmentado
            etiqueta="Cómo se ve el mástil"
            valor={s.mv}
            opciones={Object.entries(VARIANTES).map(
              ([k, v]) => [k as EstadoZapada["mv"], v.nombre] as const,
            )}
            onCambio={(mv) => cambiar({ mv })}
          />
        </Campo>
      </Seccion>
      <Seccion>
        <Campo titulo="Enlaces entre notas" ayuda={ENLACES_TEXTO[s.enl]}>
          <Segmentado
            etiqueta="Enlaces entre notas"
            valor={s.enl}
            opciones={[
              ["renovados", "Renovados"],
              ["clasicos", "Clásicos"],
            ]}
            onCambio={(enl) => cambiar({ enl })}
          />
        </Campo>
      </Seccion>
      <Seccion>
        <Subtitulo>Al tocar una nota</Subtitulo>
        <div>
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
        </div>
      </Seccion>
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
    <Segmentado
      etiqueta="Por dónde se mueven"
      valor={zona}
      opciones={ZONAS_OPCIONES}
      pulsado={(v) => (v == "todo" ? zona == "todo" : elegidas.includes(+v))}
      onCambio={(v) => (v == "todo" ? cambiar({ zona: "todo" }) : alternar(+v))}
    />
  );
}

function Frases({ s }: Props) {
  return (
    <>
      <Nota className="mb-4.5">Vale para Frases y Solo.</Nota>
      <Seccion>
        <Campo titulo="Por dónde se mueven" ayuda={textoZonas(s.zona)}>
          <ElegirZonas zona={s.zona} />
        </Campo>
      </Seccion>
      <Seccion>
        <Deslizador
          id="dif"
          nombre={<b className="font-semibold">Nivel</b>}
          texto={textoDificultad(s)}
          valor={s.dif}
          min={1}
          max={10}
          onCambio={ponerNivel}
        />
        <Nota>
          Mueve juntos las frases y las notas del mapa. También se cambia desde
          la barra de abajo.
        </Nota>
        <Subtitulo>Ajuste fino</Subtitulo>
        <Nota>Al tocar uno, el nivel queda a medida.</Nota>
        <div>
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
        {s.mode != "solo" && (
          <Casilla id="up" marcada={s.up} onCambio={(up) => cambiar({ up })}>
            Que suba sola, un punto por frase nueva
          </Casilla>
        )}
      </Seccion>
      <Seccion>
        <Subtitulo>Técnicas que aparecen</Subtitulo>
        <div id="tk" className="grid grid-cols-2">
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
      </Seccion>
      <Seccion>
        <Casilla marcada={s.ear} onCambio={(ear) => cambiar({ ear })}>
          De oído: no mostrar la frase
        </Casilla>
      </Seccion>
    </>
  );
}

function Guitarra({ s }: Props) {
  const m = useMicrofono((x) => x);
  if (!m.puede)
    return (
      <Seccion>
        <p>
          Acá el micrófono está bloqueado. Para que la página escuche tu
          guitarra, abrila en{" "}
          <Enlace href="https://zapada-guiada.vercel.app/">
            zapada-guiada.vercel.app
          </Enlace>
          .
        </p>
      </Seccion>
    );
  return (
    <>
      <Seccion>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          className="w-full"
          aria-pressed={m.escuchando}
          onClick={() => acciones.alternarMicrofono()}
        >
          {m.escuchando ? "Dejar de escuchar" : "Escuchar mi guitarra"}
        </Button>
        <Nota aria-live="polite">{m.mensaje}</Nota>
        <Probar />
        <Medidor umbral={s.gate} />
        <Campo
          titulo="Sensibilidad"
          ayuda="Si anota ruidos que no tocaste, bajala; si se pierde notas suaves, subila. La marca coral del medidor es el límite."
        >
          <Segmentado
            id="gate"
            etiqueta="Sensibilidad"
            valor={sensibilidadDe(s.gate)}
            opciones={SENSIBILIDADES}
            onCambio={(gate) => cambiar({ gate })}
          />
        </Campo>
      </Seccion>
      <Seccion>
        <label className="block" htmlFor="dev">
          <span className="mb-1.5 block text-sm font-semibold text-soft">
            Entrada
          </span>
          <Desplegable
            id="dev"
            value={m.actual}
            disabled={!m.dispositivos.length}
            onChange={(e) => cambiar({ dev: e.target.value })}
          >
            {m.dispositivos.length ? (
              m.dispositivos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre}
                </option>
              ))
            ) : (
              <option value="">
                Activá el micrófono para elegir la entrada
              </option>
            )}
          </Desplegable>
        </label>
        <Casilla marcada={s.parl} onCambio={(parl) => cambiar({ parl })}>
          Uso parlantes, no auriculares
        </Casilla>
        <Nota>
          Con auriculares escucha mucho mejor, porque no se le mezcla la banda.
          Si usás placa de audio, elegila en Entrada.
        </Nota>
      </Seccion>
    </>
  );
}

/**
 * Probar la entrada: pide una cuerda al aire y dice qué nota oyó. Si no
 * estaba escuchando, empieza; la prueba termina con la primera nota.
 */
function Probar() {
  const escuchando = useMicrofono((x) => x.escuchando);
  const oidas = useMicrofono((x) => x.oidas);
  const ultima = useMicrofono((x) => x.ultima);
  // desde cuántas notas oídas se espera (null: no se está probando)
  const [desde, setDesde] = useState<number | null>(null);
  const oyo = desde != null && oidas > desde;
  const probando = desde != null && escuchando;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
      <Button
        type="button"
        variant="campo"
        size="pildora"
        onClick={() => {
          setDesde(tiendaMicrofono.getState().oidas);
          if (!tiendaMicrofono.getState().escuchando)
            acciones.alternarMicrofono();
        }}
      >
        Probar
      </Button>
      <span role="status" className="font-semibold text-moon">
        {probando &&
          (oyo ? `Te escucho: ${ultima}` : "Tocá una cuerda al aire")}
      </span>
    </div>
  );
}

/** Nivel de la entrada y el umbral: se actualiza cada 15 ms, aparte del resto. */
function Medidor({ umbral }: { umbral: number }) {
  const nivel = useMicrofono((x) => x.nivel);
  return (
    <div
      id="mv"
      aria-hidden
      className="relative h-4 overflow-hidden rounded-lg bg-field"
    >
      <div
        id="ml"
        className="h-full bg-aqua"
        style={{ width: enMedidor(nivel) + "%" }}
      />
      <i
        id="mg"
        className="absolute inset-y-0 w-0.75 bg-coral"
        style={{ left: enMedidor(umbral) + "%" }}
      />
    </div>
  );
}
