"use client";

/*
 * El editor de canción, la parte de arriba: qué canción, los acordes
 * escritos, tono, escala, género, tempo y correr todo medio tono; y, al
 * final, guardarla. Lo de compás por compás sigue en la app original.
 * Usa las clases de la app original (#ed .g2, .w, .n, .ln2) para verse igual.
 */
import { useEffect, useRef, useState } from "react";

import { gruposDeTemas, nombreDelTono } from "@/components/ajustes/textos";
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

export function DatosCancion() {
  const s = useZapada((x) => x.song);
  const mis = useZapada((x) => x.mis);
  const bpm = useZapada((x) => x.bpm);
  const notas = notacionDe(s.k).notas;
  return (
    <>
      <div className="g2" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
        <label>
          <span>Canción</span>
          <select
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
          </select>
        </label>
      </div>
      <Acordes s={s} />
      <div className="g2" style={{ marginTop: 14 }}>
        <label>
          <span>Tono</span>
          <select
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
          </select>
        </label>
        <label>
          <span>Escala</span>
          <select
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
          </select>
        </label>
        <label>
          <span>Género</span>
          <select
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
          </select>
        </label>
        <label>
          <span>Tempo: {bpm}</span>
          <input
            type="range"
            min={40}
            max={180}
            value={bpm}
            onChange={(e) => cambiar({ bpm: +e.target.value })}
          />
        </label>
      </div>
      <div className="ln2">
        <button type="button" onClick={() => acciones.transponer(-1)}>
          Más grave
        </button>
        <button type="button" onClick={() => acciones.transponer(1)}>
          Más agudo
        </button>
        <span className="n" style={{ margin: 0 }}>
          Corre todo medio tono.
        </span>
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
      <label className="w">
        <span>Acordes, uno por compás</span>
        <textarea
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
      <p className="n" aria-live="polite">
        {aviso.error ?? aviso.nota + infoDe(s)}
      </p>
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
    <details open>
      <summary>Guardar</summary>
      <div className="ln2" style={{ marginTop: 4 }}>
        <input
          type="text"
          aria-label="Nombre de la canción"
          maxLength={40}
          style={{ flex: "1 1 200px", width: "auto" }}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <button type="button" onClick={() => acciones.guardarCancion(nombre)}>
          Guardar
        </button>
        {s.id[0] == "m" && (
          <button type="button" onClick={() => acciones.borrarCancion()}>
            Borrar
          </button>
        )}
      </div>
    </details>
  );
}
