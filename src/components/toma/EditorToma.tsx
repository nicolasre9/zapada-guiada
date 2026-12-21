"use client";

/*
 * El panel del editor de tomas: qué hay elegido (en palabras) y los botones
 * para cambiarlo. Con una nota: cuerda, traste, cómo se llega, bend o
 * vibrato, palm mute o muda, duración, lugar y borrar. Con el cursor: dónde
 * está y cuánto duran las notas que se agregan. Siempre: deshacer y rehacer,
 * y el aviso de por qué algo no se pudo.
 */
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Minus,
  Plus,
  Redo2,
  Trash2,
  Undo2,
} from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  cuerdaDe,
  describirNota,
  duracionVecina,
  llegadaPosible,
  lugarEnLaToma,
  nombreDeDuracion,
  type Adorno,
  type Llegada,
  type Toma,
} from "@/core";
import { deshacer, ponerDuracion, rehacer, useToma } from "@/estado/toma";
import { useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import {
  alternarMarca,
  borrar,
  cambiarCuerda,
  cambiarLargo,
  mover,
  ponerAdornoDe,
  ponerLlegadaDe,
  subirTraste,
} from "./editar";

/** Cada llegada: nombre y, en el celular, su letra de la tablatura. */
const LLEGADAS: [Llegada, string, string][] = [
  ["", "Púa", "Púa"],
  ["h", "Hammer-on", "H"],
  ["p", "Pull-off", "P"],
  ["s", "Slide", "S"],
];
const ADORNOS: [Adorno, string][] = [
  ["", "Nada"],
  ["b", "Bend"],
  ["v", "Vibrato"],
];
const SUBIDAS: [number, string][] = [
  [1, "½ tono"],
  [2, "1 tono"],
  [3, "1½ tonos"],
];

export function EditorToma({ toma }: { toma: Toma }) {
  const elegida = useToma((s) => s.elegida);
  const cursor = useToma((s) => s.cursor);
  const aviso = useToma((s) => s.aviso);
  const atras = useToma((s) => s.atras.length > 0);
  const adelante = useToma((s) => s.adelante.length > 0);
  const n = elegida == null ? undefined : toma.notas[elegida];
  const nn = useZapada((s) => s.nn);

  return (
    <div className="mt-3 rounded-xl border border-line px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <p
          className="min-w-0 flex-[1_1_220px] text-[15px]"
          aria-live="polite"
          id="tm-editor"
        >
          {n ? (
            describirNota(toma, n, nn)
          ) : cursor ? (
            <>
              Agregando en el {lugarEnLaToma(cursor.b)}, {cuerdaDe(cursor.s)}.
              Tocá una nota en el mástil (con la banda parada) o escribí el
              traste.
            </>
          ) : (
            <span className="text-soft">
              Tocá una nota de la tablatura para cambiarla, o un lugar vacío
              para agregar notas ahí.
            </span>
          )}
        </p>
        <span className="flex gap-2">
          <Button
            type="button"
            variant="borde"
            size="pildora-icon"
            className="size-11"
            aria-label="Deshacer"
            title="Deshacer (Ctrl+Z)"
            disabled={!atras}
            onClick={deshacer}
          >
            <Undo2 aria-hidden />
          </Button>
          <Button
            type="button"
            variant="borde"
            size="pildora-icon"
            className="size-11"
            aria-label="Rehacer"
            title="Rehacer (Ctrl+Y)"
            disabled={!adelante}
            onClick={rehacer}
          >
            <Redo2 aria-hidden />
          </Button>
        </span>
      </div>
      {aviso && (
        <p role="status" className="mt-1.5 text-[15px] font-semibold text-moon">
          {aviso}
        </p>
      )}

      {n && elegida != null && (
        <div className="mt-2 grid gap-x-5 gap-y-1.5 lg:grid-cols-2">
          <Fila nombre="Cuerda">
            <Boton onClick={() => cambiarCuerda(-1)} disabled={n.s == 1}>
              <ArrowUp aria-hidden />
              <Corto largo="Más aguda" corto="Aguda" />
            </Boton>
            <Boton onClick={() => cambiarCuerda(1)} disabled={n.s == 6}>
              <ArrowDown aria-hidden />
              <Corto largo="Más grave" corto="Grave" />
            </Boton>
          </Fila>
          <Fila nombre="Traste">
            <Paso
              menos="Traste más bajo"
              mas="Traste más alto"
              alMenos={() => subirTraste(-1)}
              alMas={() => subirTraste(1)}
            >
              {n.mu ? "x" : n.f}
            </Paso>
          </Fila>
          <Fila nombre="Llegada">
            {LLEGADAS.map(([ll, texto, corto]) => (
              <Opcion
                key={ll || "pua"}
                activa={n.t == ll}
                disabled={!!ll && !llegadaPosible(toma, elegida, ll)}
                onClick={() => ponerLlegadaDe(ll)}
              >
                <Corto largo={texto} corto={corto} />
              </Opcion>
            ))}
          </Fila>
          <Fila nombre="Adorno">
            {ADORNOS.map(([x, texto]) => (
              <Opcion
                key={x || "nada"}
                activa={n.x == x}
                onClick={() => ponerAdornoDe(x)}
              >
                {texto}
              </Opcion>
            ))}
            {n.x == "b" &&
              SUBIDAS.map(([sube, texto]) => (
                <Opcion
                  key={sube}
                  activa={(n.sube ?? 2) == sube}
                  onClick={() => ponerAdornoDe("b", sube)}
                >
                  {texto}
                </Opcion>
              ))}
          </Fila>
          <Fila nombre="Toque">
            <Opcion activa={!!n.pm} onClick={() => alternarMarca("pm")}>
              <Corto largo="Palm mute" corto="PM" />
            </Opcion>
            <Opcion activa={!!n.mu} onClick={() => alternarMarca("mu")}>
              Muda
            </Opcion>
          </Fila>
          <Fila nombre="Duración">
            <Paso
              menos="Más corta"
              mas="Más larga"
              alMenos={() => cambiarLargo(-1)}
              alMas={() => cambiarLargo(1)}
            >
              {nombreDeDuracion(n.d)}
            </Paso>
          </Fila>
          <Fila nombre="Lugar" ancha>
            <Boton onClick={() => mover(-1)}>
              <ArrowLeft aria-hidden />
              <Corto largo="Antes" corto="" />
            </Boton>
            <Boton onClick={() => mover(1)}>
              <Corto largo="Después" corto="" />
              <ArrowRight aria-hidden />
            </Boton>
            <Button
              type="button"
              variant="borde"
              size="pildora"
              className="ml-auto h-9 px-3"
              onClick={borrar}
            >
              <Trash2 aria-hidden />
              <Corto largo="Borrar nota" corto="Borrar" />
            </Button>
          </Fila>
        </div>
      )}

      {!n && cursor && (
        <div className="mt-2">
          <Fila nombre="Duran">
            <DuracionNueva />
          </Fila>
        </div>
      )}

      <details className="mt-2 text-[15px] text-soft">
        <summary className="cursor-pointer">Atajos de teclado</summary>
        <ul className="mt-1 list-disc pl-5">
          <li>Flechas ← →: la nota de al lado (con Mayúscula, la corre).</li>
          <li>Flechas ↑ ↓: a la cuerda más aguda o más grave.</li>
          <li>Números: el traste (1 y 2 seguidos, el 12).</li>
          <li>
            H, P, S: hammer-on, pull-off, slide. B: bend. V: vibrato. M: muda.
          </li>
          <li>+ y −: más larga o más corta. Supr: borrarla.</li>
          <li>Esc: de la nota al cursor, para seguir agregando.</li>
          <li>Ctrl+Z deshace, Ctrl+Y rehace.</li>
        </ul>
      </details>
    </div>
  );
}

/** Cuánto duran las notas que se agregan en el cursor. */
function DuracionNueva() {
  const d = useToma((s) => s.duracion);
  const ir = (dir: 1 | -1) => ponerDuracion(duracionVecina(d, dir) ?? d);
  return (
    <Paso
      menos="Más cortas"
      mas="Más largas"
      alMenos={() => ir(-1)}
      alMas={() => ir(1)}
    >
      {nombreDeDuracion(d)}
    </Paso>
  );
}

function Fila(p: { nombre: string; ancha?: boolean; children: ReactNode }) {
  const { nombre, children } = p;
  return (
    <div
      role="group"
      aria-label={nombre}
      className={cn(
        "flex flex-wrap items-center gap-1.5",
        p.ancha && "lg:col-span-2",
      )}
    >
      <span className="w-15 shrink-0 text-[14px] text-soft sm:w-20 sm:text-[15px]">
        {nombre}
      </span>
      {children}
    </div>
  );
}

function Boton(p: {
  onClick(): void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="campo"
      size="pildora"
      className="h-9 px-2.5 sm:px-3"
      onClick={p.onClick}
      disabled={p.disabled}
    >
      {p.children}
    </Button>
  );
}

function Opcion(p: {
  activa: boolean;
  onClick(): void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="borde"
      size="pildora"
      className="h-9 px-2.5 sm:px-3"
      aria-pressed={p.activa}
      disabled={p.disabled}
      onClick={p.onClick}
    >
      {p.children}
    </Button>
  );
}

/**
 * Un texto que en el celular se acorta (la tablatura usa la letra). Quien usa
 * lector de pantalla oye siempre el largo.
 */
function Corto({ largo, corto }: { largo: string; corto: string }) {
  return (
    <>
      {corto && (
        <span aria-hidden className="sm:hidden">
          {corto}
        </span>
      )}
      <span className="max-sm:sr-only">{largo}</span>
    </>
  );
}

/** − valor +. */
function Paso(p: {
  menos: string;
  mas: string;
  alMenos(): void;
  alMas(): void;
  children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="campo"
        size="pildora-icon"
        className="size-9"
        aria-label={p.menos}
        onClick={p.alMenos}
      >
        <Minus aria-hidden />
      </Button>
      <b className="min-w-12 text-center">{p.children}</b>
      <Button
        type="button"
        variant="campo"
        size="pildora-icon"
        className="size-9"
        aria-label={p.mas}
        onClick={p.alMas}
      >
        <Plus aria-hidden />
      </Button>
    </span>
  );
}
