"use client";

/*
 * Lo que se cambia seguido, a mano y sin abrir Ajustes (también con la banda
 * andando): el tempo, el nivel y cómo se ve el mástil. Van en la barra de
 * abajo: el tempo al lado de Empezar, lo demás con los botones del modo. Los mismos valores están en Ajustes
 * y en el editor de la canción: todos leen y cambian el mismo estado.
 */
import { Minus, Plus, Ruler } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";

import { Segmentado } from "@/components/ajustes/controles";
import { RANGOS_TEXTO, enNivel } from "@/components/ajustes/textos";
import { VARIANTES } from "@/components/mastil/geometria";
import { Button } from "@/components/ui/button";
import {
  cambiar,
  ponerNivel,
  useZapada,
  type EstadoZapada,
} from "@/estado/zapada";
import { cn } from "@/lib/utils";

/** Los límites del tempo, los mismos que en Ajustes y en el editor. */
export const TEMPO_MIN = 40;
export const TEMPO_MAX = 180;

/** El nivel y el mástil. En Riffs y en el editor no hay frases ni mapa a la vista. */
export function NivelYMastil() {
  const modo = useZapada((s) => s.mode);
  if (modo != "libre" && modo != "preg" && modo != "solo") return null;
  return (
    <>
      <Nivel />
      <MenuMastil />
    </>
  );
}

/** Un valor con − y + a los costados, en una sola píldora. */
function Paso(p: {
  id: string;
  /** Qué es, para los lectores de pantalla ("Tempo", "Nivel"). */
  nombre: string;
  menos: string;
  mas: string;
  puedeMenos: boolean;
  puedeMas: boolean;
  onMenos(): void;
  onMas(): void;
  children: ReactNode;
  className?: string;
}) {
  const boton =
    "size-11 rounded-full px-0 [&_svg:not([class*='size-'])]:size-4.5";
  return (
    <div
      id={p.id}
      role="group"
      aria-label={p.nombre}
      className={cn(
        "flex h-11 flex-none items-center rounded-full bg-field",
        p.className,
      )}
    >
      <Button
        type="button"
        variant="campo"
        size="pildora"
        className={boton}
        aria-label={p.menos}
        disabled={!p.puedeMenos}
        onClick={p.onMenos}
      >
        <Minus aria-hidden />
      </Button>
      <span
        aria-live="polite"
        className="min-w-0 px-0.5 text-center text-base leading-none font-semibold whitespace-nowrap"
      >
        {p.children}
      </span>
      <Button
        type="button"
        variant="campo"
        size="pildora"
        className={boton}
        aria-label={p.mas}
        disabled={!p.puedeMas}
        onClick={p.onMas}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );
}

/** El tempo de la canción, de a un BPM (con la banda andando, cambia en el acto). */
export function Tempo() {
  const bpm = useZapada((s) => s.bpm);
  const ir = (v: number) =>
    cambiar({ bpm: Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, v)) });
  return (
    <Paso
      id="tempo"
      nombre="Tempo"
      menos="Más lento"
      mas="Más rápido"
      puedeMenos={bpm > TEMPO_MIN}
      puedeMas={bpm < TEMPO_MAX}
      onMenos={() => ir(bpm - 1)}
      onMas={() => ir(bpm + 1)}
    >
      {/* lugar para tres cifras: al pasar de 99 a 100 no se corre nada */}
      <span className="inline-block min-w-[3ch] text-end tabular-nums">
        {bpm}
      </span>{" "}
      <span className="text-sm font-medium text-soft">BPM</span>
    </Paso>
  );
}

/**
 * El nivel, de 1 a 10: mueve juntos las frases y las notas del mapa. Si se
 * tocó un ajuste fino en Ajustes dice "A medida", y − / + vuelven al nivel
 * más cercano.
 */
function Nivel() {
  const dif = useZapada((s) => s.dif);
  const df = useZapada((s) => s.df);
  const lvl = useZapada((s) => s.lvl);
  const justo = enNivel({ dif, df, lvl });
  return (
    <Paso
      id="nivel"
      nombre="Nivel"
      menos="Más fácil"
      mas="Más difícil"
      puedeMenos={!justo || dif > 1}
      puedeMas={!justo || dif < 10}
      onMenos={() => ponerNivel(justo ? dif - 1 : dif)}
      onMas={() => ponerNivel(justo ? dif + 1 : dif)}
    >
      {justo ? (
        <>
          <span className="text-sm font-medium text-soft">Nivel</span> {dif}
        </>
      ) : (
        <span className="text-sm">A medida</span>
      )}
    </Paso>
  );
}

const PUNTOS = [
  ["nota", "Nota"],
  ["traste", "Traste"],
  ["grado", "Grado"],
  ["dedo", "Dedo"],
] as const;

/** Cuánto mástil se ve, qué dicen los puntos y la vista, en un menú chico. */
function MenuMastil() {
  const ran = useZapada((s) => s.ran);
  const lab = useZapada((s) => s.lab);
  const mv = useZapada((s) => s.mv);
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          type="button"
          id="vmast"
          variant="borde"
          size="pildora"
          className="flex-none"
        >
          <Ruler aria-hidden />
          Mástil
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={10}
          collisionPadding={12}
          aria-label="Cómo se ve el mástil"
          className="z-30 w-[min(400px,calc(100vw-24px))] space-y-4 rounded-2xl bg-deep p-4 shadow-[0_-10px_40px_#000a] ring-1 ring-line"
        >
          <Grupo
            titulo="Trastes a la vista"
            nota="Lo que se dibuja. Por dónde se mueven las frases se elige en Ajustes › Frases."
          >
            <Segmentado
              etiqueta="Trastes a la vista"
              valor={ran}
              opciones={RANGOS_TEXTO}
              onCambio={(ran) => cambiar({ ran })}
            />
          </Grupo>
          <Grupo titulo="Qué dicen los puntos">
            <Segmentado
              etiqueta="Qué dicen los puntos"
              valor={lab}
              opciones={PUNTOS}
              onCambio={(lab) => cambiar({ lab })}
            />
          </Grupo>
          <Grupo titulo="Vista">
            <Segmentado
              etiqueta="Vista del mástil"
              valor={mv}
              opciones={Object.entries(VARIANTES).map(
                ([k, v]) => [k as EstadoZapada["mv"], v.nombre] as const,
              )}
              onCambio={(mv) => cambiar({ mv })}
            />
          </Grupo>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Grupo(p: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-soft">{p.titulo}</p>
      {p.children}
      {p.nota && <p className="mt-1.5 text-sm text-soft">{p.nota}</p>}
    </div>
  );
}
