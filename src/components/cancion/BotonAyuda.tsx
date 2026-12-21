"use client";

/*
 * El signo de pregunta al lado de cada título de Canción: abre una ayuda
 * corta, con qué es y qué probar. Se abre con un toque (no al pasar el mouse)
 * para que sirva igual en el celular; Escape o tocar afuera la cierran.
 */
import { CircleHelp, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useId, type ReactNode } from "react";

import { conNotas } from "@/core";
import { useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import { AYUDAS, type AyudaId } from "./ayudas";

const REDONDO =
  "relative inline-flex min-h-0 items-center justify-center rounded-full bg-transparent p-0 text-soft after:absolute after:-inset-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white data-[state=open]:text-moon";

export function BotonAyuda({
  de,
  ahora,
}: {
  de: AyudaId;
  /** Qué quiere decir lo que está elegido: [nombre, explicación]. */
  ahora?: readonly [string, string];
}) {
  const a = AYUDAS[de];
  const nn = useZapada((s) => s.nn);
  const t = (x: string) => conNotas(x, nn);
  const titulo = useId();
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`Ayuda: ${a.titulo}`}
        className={cn(REDONDO, "size-7")}
      >
        <CircleHelp aria-hidden className="size-5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-labelledby={titulo}
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 max-h-(--radix-popover-content-available-height) w-[min(440px,calc(100vw-24px))] [scrollbar-width:thin] overflow-y-auto rounded-2xl border border-line bg-deep px-4 pt-3 pb-4 text-base leading-normal text-ink shadow-[0_12px_32px_#0009] outline-none"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 id={titulo} className="font-display text-[21px] leading-tight">
              {a.titulo}
            </h3>
            <Popover.Close
              aria-label="Cerrar la ayuda"
              className={cn(REDONDO, "size-8 flex-none")}
            >
              <X aria-hidden className="size-5" />
            </Popover.Close>
          </div>
          <p className="mt-1.5 text-[15px]">{t(a.que)}</p>
          {ahora && (
            <p className="mt-3 rounded-xl bg-field/60 px-3 py-2 text-[15px]">
              <b className="text-moon">Ahora, {ahora[0]}:</b> {t(ahora[1])}
            </p>
          )}
          <p className="mt-3 text-sm font-semibold text-soft">Para probar</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px]">
            {a.probar.map((x) => (
              <li key={x}>{t(x)}</li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Un título con su ayuda al lado. */
export const ConAyuda = (p: {
  de: AyudaId;
  ahora?: readonly [string, string];
  className?: string;
  children: ReactNode;
}) => (
  <div className={cn("flex items-center gap-2", p.className)}>
    {p.children}
    <BotonAyuda de={p.de} ahora={p.ahora} />
  </div>
);

/** Un campo con su ayuda: el título es la etiqueta del control (recibe su id). */
export function CampoConAyuda(p: {
  titulo: string;
  de: AyudaId;
  ahora?: readonly [string, string];
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <ConAyuda de={p.de} ahora={p.ahora} className="mb-1.5">
        <label htmlFor={id} className="text-sm font-semibold text-soft">
          {p.titulo}
        </label>
      </ConAyuda>
      {p.children(id)}
    </div>
  );
}
