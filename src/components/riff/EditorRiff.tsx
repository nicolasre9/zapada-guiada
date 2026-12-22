"use client";

/*
 * El editor del riff (modo Riff): ritmo, dibujo, remate y toque, la nota
 * elegida (en la tablatura o en el mástil) y los riffs guardados. Escuchar, deshacer y guardar
 * van junto a la tablatura (AccionesRiff), para que se vean sin scroll.
 */
import { Save, Undo2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  CAJA,
  Casilla,
  Nota,
  Segmentado,
} from "@/components/ajustes/controles";
import { Button } from "@/components/ui/button";
import { CANTIDADES, DIBUJOS, REMATES, TOQUES, type Riff } from "@/core";
import { acciones } from "@/estado/puente";
import { mismoRiff, useRiff, type AjusteRiff } from "@/estado/riff";
import { useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

const DIBUJO = Object.entries(DIBUJOS).map(
  ([id, [nombre]]) => [id, nombre] as const,
);

/** Una fila de botones y avisos. */
const FILA = "mt-3.5 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2";

export function EditorRiff() {
  const riff = useZapada((s) => s.riff);
  if (!riff) return null;
  return (
    <>
      <NotaElegida />
      <Opciones
        titulo="Ritmo"
        k="n"
        riff={riff}
        lista={CANTIDADES}
        otro={["Otro ritmo", acciones.otroRitmo]}
      />
      <Opciones
        titulo="Dibujo"
        k="d"
        riff={riff}
        lista={DIBUJO}
        otro={["Otro dibujo", acciones.otroDibujo]}
        texto={DIBUJOS[riff.d][1]}
      />
      <Opciones titulo="Remate" k="e" riff={riff} lista={REMATES} />
      <Opciones titulo="Toque" k="q" riff={riff} lista={TOQUES} />
      <SigueLosAcordes riff={riff} />
      <Guardados riff={riff} />
    </>
  );
}

function NotaElegida() {
  const { nota, corriendo } = useRiff((s) => s);
  if (corriendo) return <div className={cn(FILA, "mt-0")} />;
  return (
    <div className={cn(FILA, "mt-0")}>
      {nota ? (
        <div className="flex flex-wrap items-center gap-2">
          <b>{nota.texto}</b>
          <Boton onClick={() => acciones.moverNotaRiff(-1)}>Más grave</Boton>
          <Boton onClick={() => acciones.moverNotaRiff(1)}>Más aguda</Boton>
          <Boton onClick={() => acciones.silenciarNotaRiff()}>
            {nota.muda ? "Que suene" : "Silenciar"}
          </Boton>
        </div>
      ) : (
        <Nota>
          Para cambiar una sola nota, tocala en la tablatura o en el mástil.
        </Nota>
      )}
    </div>
  );
}

function Boton(p: {
  onClick(): void;
  children: ReactNode;
  disabled?: boolean;
  borde?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={p.borde ? "borde" : "campo"}
      size="pildora"
      disabled={p.disabled}
      onClick={p.onClick}
    >
      {p.children}
    </Button>
  );
}

function Opciones({
  titulo,
  k,
  riff,
  lista,
  otro,
  texto,
}: {
  titulo: string;
  k: AjusteRiff;
  riff: Riff;
  lista: readonly (readonly [string | number, string])[];
  otro?: [string, () => void];
  texto?: string;
}) {
  return (
    <div className="grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2 border-b border-line py-2.5 max-[620px]:grid-cols-[minmax(0,1fr)_auto]">
      <b className="font-display text-[22px] leading-tight font-normal">
        {titulo}
      </b>
      <Segmentado
        etiqueta={titulo}
        valor={riff[k] as string | number}
        opciones={lista}
        onCambio={(v) => acciones.cambiarRiff(k, v)}
        className="max-[620px]:col-span-full max-[620px]:row-start-2"
      />
      {otro && (
        <Boton borde onClick={otro[1]}>
          {otro[0]}
        </Boton>
      )}
      {texto && (
        <Nota className="col-[2/-1] max-[620px]:col-span-full">{texto}</Nota>
      )}
    </div>
  );
}

function SigueLosAcordes({ riff }: { riff: Riff }) {
  return (
    <div className="mt-3.5">
      <Casilla
        marcada={!!riff.sg}
        onCambio={(v) => acciones.cambiarRiff("sg", v ? 1 : 0)}
      >
        Sigue los acordes
      </Casilla>
      <Nota className="pl-8">
        {riff.sg
          ? "El riff se muda a cada acorde: mismo dibujo, otras notas."
          : "El riff queda en el tono, igual sobre todos los acordes."}{" "}
        Cambiar una pieza deja las otras tres como están.
      </Nota>
    </div>
  );
}

/**
 * Junto a la tablatura: escuchar el riff (los dos se esconden con la banda
 * sonando), deshacer el último cambio y guardarlo con un nombre.
 */
export function AccionesRiff({ escuchar }: { escuchar: ReactNode }) {
  const hayAnterior = useRiff((s) => s.hayAnterior);
  const sugerido = useRiff((s) => s.sugerido);
  const [nombre, setNombre] = useState<string | null>(null);
  const caja = useRef<HTMLInputElement>(null);
  const abrir = useRef<HTMLButtonElement>(null);
  const editando = nombre != null;
  useEffect(() => {
    if (editando) caja.current?.select();
  }, [editando]);
  const cerrar = () => {
    setNombre(null);
    requestAnimationFrame(() => abrir.current?.focus());
  };
  const guardar = () => {
    acciones.guardarRiff(nombre ?? "");
    cerrar();
  };
  return (
    <>
      {escuchar}
      <Boton disabled={!hayAnterior} onClick={() => acciones.volverRiff()}>
        <Undo2 aria-hidden />
        Deshacer
      </Boton>
      {editando ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            guardar();
          }}
        >
          <input
            ref={caja}
            type="text"
            aria-label="Nombre del riff"
            maxLength={40}
            className={cn(CAJA, "w-48 bg-deep")}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key == "Escape") {
                e.stopPropagation();
                cerrar();
              }
            }}
          />
          <Button type="submit" variant="coral" size="pildora">
            Guardar
          </Button>
          <Boton onClick={cerrar}>Cancelar</Boton>
        </form>
      ) : (
        <Button
          ref={abrir}
          type="button"
          variant="campo"
          size="pildora"
          onClick={() => setNombre(sugerido)}
        >
          <Save aria-hidden />
          Guardar riff
        </Button>
      )}
    </>
  );
}

function Guardados({ riff }: { riff: Riff }) {
  const guardados = useZapada((s) => s.rfs);
  const actual = guardados.some((x) => mismoRiff(x.r, riff));
  return (
    <div className={FILA}>
      <Segmentado
        etiqueta="Riffs guardados"
        valor={-1}
        opciones={guardados.map((x, i) => [i, x.n] as const)}
        pulsado={(i) => mismoRiff(guardados[i].r, riff)}
        onCambio={(i) => acciones.elegirRiffGuardado(i)}
      />
      {actual && (
        <Boton borde onClick={() => acciones.borrarRiffGuardado()}>
          Borrar este
        </Boton>
      )}
    </div>
  );
}
