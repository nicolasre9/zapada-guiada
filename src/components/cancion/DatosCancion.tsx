"use client";

/*
 * El editor de canción, la parte de arriba: qué canción, los acordes
 * escritos, tono, escala, género, tempo y correr todo medio tono; y, al
 * final, guardarla. Compás por compás está en EditorCompases.tsx.
 */
import { useEffect, useRef, useState } from "react";

import {
  CAJA,
  Campo,
  Desplegable,
  Nota,
  Plegable,
} from "@/components/ajustes/controles";
import { gruposDeTemas, nombreDelTono } from "@/components/ajustes/textos";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  GENEROS,
  MODOS,
  acorde,
  lee,
  nombreAcorde,
  notacionDe,
  type AcordeId,
  type Tema,
} from "@/core";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";

/**
 * Los acordes como se escriben, con "x2" para los compases repetidos; con
 * sostenidos o bemoles según el tono.
 */
export function escrito(s: Pick<Tema, "c" | "k">) {
  const cifrado = notacionDe(s.k).cifrado;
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
export const infoDe = (s: Tema) =>
  `${s.c.length} ${s.c.length > 1 ? "compases" : "compás"}. ${
    s.a ? "Por los acordes, parece estar en" : "Está en"
  } ${nombreDelTono(s)}.`;

/** Lo que se avisa al leer lo escrito: un error, o lo que no se entendió. */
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
        ? "No encontré acordes ahí. Probá con algo como: Am F C G"
        : "Escribí al menos un acorde.",
      nota: "",
    };
  return {
    acordes: c,
    nota:
      (mas ? "Entran 32 compases: tomé los primeros. " : "") +
      (mal.length ? `No entendí: ${mal.slice(0, 4).join(", ")}. ` : ""),
  };
}

/** Una fila de botones. */
export const FILA = "mt-3.5 flex flex-wrap items-center gap-2";

export function DatosCancion() {
  const s = useZapada((x) => x.song);
  const mis = useZapada((x) => x.mis);
  const bpm = useZapada((x) => x.bpm);
  const notas = notacionDe(s.k).notas;
  return (
    <>
      <Campo titulo="Canción" etiqueta>
        <Desplegable
          className="bg-deep"
          value={s.id}
          onChange={(e) =>
            e.target.value && acciones.elegirTema(e.target.value)
          }
        >
          {!s.id && <option value="">{s.n}, sin guardar</option>}
          {gruposDeTemas(mis).map((g) => (
            <optgroup key={g.nombre} label={g.nombre}>
              {g.temas.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.nombre}
                </option>
              ))}
            </optgroup>
          ))}
        </Desplegable>
      </Campo>
      <Acordes s={s} />
      <div className="mt-3.5 grid grid-cols-4 items-end gap-x-4 gap-y-3.5 max-[820px]:grid-cols-2">
        <Campo titulo="Tono" etiqueta>
          <Desplegable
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
        </Campo>
        <Campo titulo="Escala" etiqueta>
          <Desplegable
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
        </Campo>
        <Campo titulo="Género" etiqueta>
          <Desplegable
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
        </Campo>
        <Campo titulo={`Tempo: ${bpm}`} etiqueta>
          <input
            type="range"
            min={40}
            max={180}
            value={bpm}
            onChange={(e) => cambiar({ bpm: +e.target.value })}
          />
        </Campo>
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
      </div>
    </>
  );
}

/** Los acordes escritos: se leen un rato después de dejar de escribir. */
function Acordes({ s }: { s: Tema }) {
  const [texto, setTexto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ error?: string; nota: string }>({
    nota: "",
  });
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  const leer = (t: string) => {
    clearTimeout(espera.current);
    const r = avisoDeLectura(t);
    setAviso({ error: r.error, nota: r.nota });
    if (r.acordes.length && r.acordes.join() != s.c.join())
      acciones.cambiarAcordes(r.acordes);
  };

  return (
    <>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-semibold text-soft">
          Acordes, uno por compás
        </span>
        <textarea
          className={cn(
            CAJA,
            "block resize-y bg-deep text-[21px] leading-[1.45]",
          )}
          rows={2}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          value={texto ?? escrito(s)}
          onFocus={() => setTexto(escrito(s))}
          onChange={(e) => {
            const t = e.target.value;
            setTexto(t);
            clearTimeout(espera.current);
            espera.current = setTimeout(() => leer(t), 700);
          }}
          onBlur={(e) => {
            leer(e.target.value);
            setTexto(null);
          }}
          onKeyDown={(e) => {
            if (e.key == "Enter") {
              e.preventDefault();
              leer(e.currentTarget.value);
            }
          }}
        />
      </label>
      <Nota className="mt-2.5" aria-live="polite">
        {aviso.error ?? aviso.nota + infoDe(s)}
      </Nota>
    </>
  );
}

/** Guardar la canción en este navegador, o borrarla de las propias. */
export function GuardarCancion() {
  const s = useZapada((x) => x.song);
  // el nombre vuelve al de la canción cada vez que cambia de canción
  return <Guardar key={s.id + "|" + s.n} s={s} />;
}

function Guardar({ s }: { s: Tema }) {
  const [nombre, setNombre] = useState(s.n);
  return (
    <Plegable titulo="Guardar" open>
      <div className={cn(FILA, "mt-1")}>
        <input
          type="text"
          aria-label="Nombre de la canción"
          maxLength={40}
          className={cn(CAJA, "w-auto flex-[1_1_200px] bg-deep")}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <Button
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => acciones.guardarCancion(nombre)}
        >
          Guardar
        </Button>
        {s.id[0] == "m" && (
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => acciones.borrarCancion()}
          >
            Borrar
          </Button>
        )}
      </div>
    </Plegable>
  );
}
