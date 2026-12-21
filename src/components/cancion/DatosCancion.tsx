"use client";

/*
 * El editor de canción, la parte de arriba: elegir otra y volver al modo en
 * el que se estaba, guardarla y deshacer, los acordes escritos, tono, escala, género, tempo y correr todo
 * medio tono. Compás por compás está en EditorCompases.tsx.
 */
import { ArrowLeft, Undo2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { CAJA, Desplegable, Nota } from "@/components/ajustes/controles";
import { nombreDelTono } from "@/components/ajustes/textos";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  GENEROS,
  MODOS,
  acorde,
  desencontrados,
  lee,
  nombreAcorde,
  notacionDe,
  type Sistema,
  otrosTonos,
  tonoDe,
  type AcordeId,
  type Tema,
} from "@/core";
import { usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import {
  NOMBRE_DEL_MODO,
  cambiar,
  cerrarEditor,
  useZapada,
} from "@/estado/zapada";
import { nombreDeCopia, pisaA } from "@/motor/cancion";

import { SOBRE_EL_GENERO, SOBRE_LA_ESCALA } from "./ayudas";
import { BotonAyuda, CampoConAyuda, ConAyuda } from "./BotonAyuda";

/**
 * Los acordes como se escriben, con "x2" para los compases repetidos; con
 * sostenidos o bemoles según el tono.
 */
export function escrito(s: Pick<Tema, "c" | "k">, sistema: Sistema) {
  const cifrado = notacionDe(s.k, sistema).cifrado;
  const n = s.c.map((x) => nombreAcorde(acorde(x), cifrado));
  const o: string[] = [];
  for (let i = 0; i < n.length;) {
    let j = i;
    while (j < n.length && n[j] == n[i]) j++;
    o.push(n[i] + (j - i > 1 ? " x" + (j - i) : ""));
    i = j;
  }
  return o.join("  ");
}

/** Cuántos compases tiene y en qué tono está (o parece estar). */
export const infoDe = (s: Tema, sistema: Sistema) =>
  `${s.c.length} ${s.c.length > 1 ? "compases" : "compás"}. ${
    s.a ? "Por los acordes, parece estar en" : "Está en"
  } ${nombreDelTono(s, sistema)}.`;

/**
 * En qué compás iría cada palabra que no se entendió: uno más que los acordes
 * leídos antes de ella.
 */
export function dondeVan(texto: string, mal: string[]) {
  let desde = 0;
  return mal.map((palabra) => {
    // (lee limpia algunos paréntesis: si no aparece tal cual, va al final)
    const j = texto.indexOf(palabra, desde);
    const i = j < 0 ? texto.length : j;
    desde = i + palabra.length;
    return { palabra, compas: lee(texto.slice(0, i)).c.length + 1 };
  });
}

/**
 * Lo que se avisa al leer lo escrito. Con algo que no se entendió es un error:
 * no se aplica (quedaría un compás menos y se perdería dónde corregir) y
 * sigue sonando la versión anterior.
 */
export function avisoDeLectura(texto: string): {
  acordes: AcordeId[];
  error?: string;
  nota: string;
} {
  const { c, mal, mas } = lee(texto);
  if (!c.length)
    return {
      acordes: [],
      error: texto.trim()
        ? "No encontré acordes ahí. Probá con algo como: Am F C G o Lam Fa Do Sol"
        : "Escribí al menos un acorde.",
      nota: "",
    };
  if (mal.length) {
    const d = dondeVan(texto, mal);
    const lista = d
      .slice(0, 3)
      .map((x, i) => `“${x.palabra}” en ${i ? "el" : "el compás"} ${x.compas}`)
      .join(", ");
    return {
      acordes: [],
      error: `No reconocí ${lista}${d.length > 3 ? " y otros" : ""}. Corregilo para aplicar los cambios; mientras tanto suena la versión anterior.`,
      nota: "",
    };
  }
  return {
    acordes: c,
    nota: mas ? "Entran 32 compases: tomé los primeros. " : "",
  };
}

/** Una fila de botones. */
export const FILA = "mt-3.5 flex flex-wrap items-center gap-2";

export function DatosCancion() {
  const s = useZapada((x) => x.song);
  const ant = useZapada((x) => x.ant);
  const bpm = useZapada((x) => x.bpm);
  const nn = useZapada((x) => x.nn);
  const notas = notacionDe(s.k, nn).notas;
  return (
    <>
      <div className={cn(FILA, "mt-0")}>
        <h2 className="mr-auto text-[19px] font-semibold text-moon">
          Editar canción
        </h2>
        <Button
          type="button"
          variant="borde"
          size="pildora"
          aria-haspopup="dialog"
          onClick={() => acciones.cambiarCancion()}
        >
          Elegir otra
        </Button>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => {
            cerrarEditor();
            scrollTo({ top: 0 });
          }}
        >
          <ArrowLeft aria-hidden />
          Volver a {NOMBRE_DEL_MODO[ant]}
        </Button>
      </div>
      <GuardarCancion />
      <Acordes s={s} />
      <Tonos s={s} />
      <div className="mt-3.5 grid grid-cols-4 items-end gap-x-4 gap-y-3.5 max-[820px]:grid-cols-2">
        <CampoConAyuda titulo="Tono" de="tono">
          {(id) => (
            <Desplegable
              id={id}
              className="bg-deep"
              value={s.a ? "a" : s.k.r}
              onChange={(e) =>
                acciones.cambiarTono(
                  e.target.value == "a" ? "a" : +e.target.value,
                )
              }
            >
              <option value="a">
                {s.a ? `${notas[s.k.r]} (auto)` : "Detectar"}
              </option>
              {notas.map((n, i) => (
                <option key={i} value={i}>
                  {n}
                </option>
              ))}
            </Desplegable>
          )}
        </CampoConAyuda>
        <CampoConAyuda
          titulo="Escala"
          de="escala"
          ahora={[MODOS[s.k.mo].n, SOBRE_LA_ESCALA[s.k.mo]]}
        >
          {(id) => (
            <Desplegable
              id={id}
              className="bg-deep"
              value={s.k.mo}
              onChange={(e) =>
                acciones.cambiarEscala(e.target.value as Tema["k"]["mo"])
              }
            >
              {Object.entries(MODOS).map(([id, m]) => (
                <option key={id} value={id}>
                  {m.n}
                </option>
              ))}
            </Desplegable>
          )}
        </CampoConAyuda>
        <CampoConAyuda
          titulo="Género"
          de="genero"
          ahora={[GENEROS[s.g].n, SOBRE_EL_GENERO[s.g]]}
        >
          {(id) => (
            <Desplegable
              id={id}
              className="bg-deep"
              value={s.g}
              onChange={(e) =>
                acciones.cambiarGenero(e.target.value as Tema["g"])
              }
            >
              {Object.entries(GENEROS).map(([id, g]) => (
                <option key={id} value={id}>
                  {g.n}
                </option>
              ))}
            </Desplegable>
          )}
        </CampoConAyuda>
        <CampoConAyuda titulo={`Tempo: ${bpm} BPM`} de="tempo">
          {(id) => (
            <input
              id={id}
              type="range"
              min={40}
              max={180}
              value={bpm}
              onChange={(e) => cambiar({ bpm: +e.target.value })}
            />
          )}
        </CampoConAyuda>
      </div>
      <div className={FILA}>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => acciones.transponer(-1)}
        >
          Más grave
        </Button>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => acciones.transponer(1)}
        >
          Más agudo
        </Button>
        <Nota>Corre todo medio tono.</Nota>
        <BotonAyuda de="transponer" />
      </div>
    </>
  );
}

const CHICO = "h-9 min-h-9 px-3 text-[15px]";

/**
 * Si la guitarra y los acordes no están en el mismo tono, lo avisa y lo
 * arregla con un botón. Si coinciden, muestra en qué otros tonos se puede
 * improvisar sobre los mismos acordes.
 */
function Tonos({ s }: { s: Tema }) {
  const nn = useZapada((x) => x.nn);
  if (desencontrados(s.c, s.k)) {
    const k = tonoDe(s.c);
    return (
      <div
        role="status"
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-coral/15 px-3.5 py-2.5"
      >
        <p className="flex-[1_1_300px] text-[15px]">
          <b>La guitarra y los acordes no combinan.</b> La escala elegida es{" "}
          {nombreDelTono(s, nn)} y los acordes parecen estar en{" "}
          {nombreDelTono({ ...s, k }, nn)}: puede sonar desafinado.
        </p>
        <Button
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => acciones.cambiarTono("a")}
        >
          Usar {nombreDelTono({ ...s, k }, nn)}
        </Button>
      </div>
    );
  }
  const otros = otrosTonos(s.c, s.k);
  if (!otros.length) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <Nota>Con estos mismos acordes, la guitarra también puede ir en</Nota>
      {otros.map((k) => (
        <Button
          key={k.r + k.mo}
          type="button"
          variant="borde"
          size="pildora"
          className={CHICO}
          onClick={() => acciones.cambiarTono(k)}
        >
          {nombreDelTono({ ...s, k }, nn)}
        </Button>
      ))}
    </div>
  );
}

/**
 * Los acordes escritos: se leen un rato después de dejar de escribir. Lo
 * escrito (el borrador) se guarda aparte de la progresión: si algo no se
 * entiende, no se aplica y el borrador queda tal cual, también al salir del
 * campo, para corregirlo. Si la canción cambia por otro lado (Deshacer, otra
 * canción), el borrador y su aviso se descartan.
 */
function Acordes({ s }: { s: Tema }) {
  const nn = useZapada((x) => x.nn);
  const [texto, setTexto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ error?: string; nota: string }>({
    nota: "",
  });
  // la progresión que se ve y la última que aplicó este campo: si cambia a
  // otra que no es esa, la cambiaron por otro lado
  const actual = s.c.join();
  const [vista, setVista] = useState(actual);
  const [aplicada, setAplicada] = useState("");
  if (actual != vista) {
    setVista(actual);
    if (actual != aplicada) {
      setTexto(null);
      setAviso({ nota: "" });
    }
  }
  const id = useId();
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  /** Lee lo escrito y, si se entendió todo, lo aplica. ¿Se entendió? */
  const leer = (t: string) => {
    clearTimeout(espera.current);
    const r = avisoDeLectura(t);
    setAviso({ error: r.error, nota: r.nota });
    if (r.acordes.length && r.acordes.join() != actual) {
      setAplicada(r.acordes.join());
      acciones.cambiarAcordes(r.acordes);
    }
    return !r.error;
  };

  return (
    <>
      <div className="mt-4">
        <ConAyuda de="acordes" className="mb-1.5">
          <label htmlFor={id} className="text-sm font-semibold text-soft">
            Acordes, uno por compás
          </label>
        </ConAyuda>
        <textarea
          id={id}
          className={cn(
            CAJA,
            "block resize-y bg-deep text-[21px] leading-[1.45]",
          )}
          rows={2}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-invalid={!!aviso.error}
          aria-describedby={`${id}-aviso`}
          value={texto ?? escrito(s, nn)}
          onFocus={() => setTexto((t) => t ?? escrito(s, nn))}
          onChange={(e) => {
            const t = e.target.value;
            setTexto(t);
            clearTimeout(espera.current);
            espera.current = setTimeout(() => leer(t), 700);
          }}
          onBlur={(e) => {
            // con un error, lo escrito se queda para corregirlo
            if (leer(e.target.value)) setTexto(null);
          }}
          onKeyDown={(e) => {
            if (e.key == "Enter") {
              e.preventDefault();
              leer(e.currentTarget.value);
            }
          }}
        />
      </div>
      <Nota
        id={`${id}-aviso`}
        className={cn("mt-2.5", aviso.error && "text-coral")}
        aria-live="polite"
      >
        {aviso.error ?? aviso.nota + infoDe(s, nn)}
      </Nota>
    </>
  );
}

/** Si la canción abierta está guardada, en pocas palabras. */
export const estadoDeGuardado = (id: string) =>
  id[0] == "m"
    ? "Guardada: los cambios se guardan solos."
    : id
      ? "De la lista. Si la cambiás, queda como una versión tuya sin guardar."
      : "Sin guardar.";

/** Guardar la canción en este navegador, borrarla de las propias y deshacer. */
function GuardarCancion() {
  const s = useZapada((x) => x.song);
  // el nombre vuelve al de la canción cada vez que cambia de canción
  return <Guardar key={s.id + "|" + s.n} s={s} />;
}

function Guardar({ s }: { s: Tema }) {
  const mis = useZapada((x) => x.mis);
  const hayCambios = usePantalla((x) => x.hayCambios);
  const [nombre, setNombre] = useState(s.n);
  // ya hay otra con ese nombre: se pregunta antes de reemplazarla
  const [pisa, setPisa] = useState<string | null>(null);
  const copia = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pisa) copia.current?.focus();
  }, [pisa]);
  const propia = s.id[0] == "m";
  const guardar = () => {
    const otra = pisaA({ song: s, mis }, nombre);
    if (otra) setPisa(otra);
    else acciones.guardarCancion(nombre);
  };
  return (
    <div className="mt-2.5">
      <div className={cn(FILA, "mt-0")}>
        <input
          type="text"
          aria-label="Nombre de la canción"
          maxLength={40}
          className={cn(CAJA, "w-auto flex-[1_1_200px] bg-deep")}
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setPisa(null);
          }}
        />
        {(!propia || nombre.trim() != s.n) && (
          <Button
            type="button"
            variant={s.id ? "campo" : "default"}
            size="pildora"
            onClick={guardar}
          >
            {propia ? "Guardar como otra" : "Guardar canción"}
          </Button>
        )}
        {propia && (
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => acciones.borrarCancion()}
          >
            Borrar
          </Button>
        )}
        <Button
          type="button"
          variant="borde"
          size="pildora"
          disabled={!hayCambios}
          title="Vuelve atrás el último cambio de la canción"
          onClick={() => acciones.deshacerCancion()}
        >
          <Undo2 aria-hidden />
          Deshacer
        </Button>
      </div>
      {pisa ? (
        <div className={cn(FILA, "mt-2.5")}>
          <span className="text-[15px]" role="status">
            Ya tenés una canción que se llama “{pisa}”.
          </span>
          <Button
            ref={copia}
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => acciones.guardarCancion(nombreDeCopia(mis, pisa))}
          >
            Guardar como “{nombreDeCopia(mis, pisa)}”
          </Button>
          <Button
            type="button"
            variant="borde"
            size="pildora"
            onClick={() => {
              setPisa(null);
              acciones.guardarCancion(pisa);
            }}
          >
            Reemplazarla
          </Button>
        </div>
      ) : (
        <Nota className={cn("mt-1.5", !s.id && "font-semibold text-moon")}>
          {estadoDeGuardado(s.id)}
        </Nota>
      )}
    </div>
  );
}
