"use client";

/*
 * Lo que se lee mirando el mástil mientras suena la banda: la cuenta de
 * entrada, al lado del acorde (así no tapa el mapa justo cuando se elige
 * dónde arrancar); el aviso de que el sonido no arranca, en el medio; y la
 * consigna con la fase y el compás arriba a la derecha, debajo de los
 * compases.
 */
import { Ear, Guitar, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

/** La cuenta de entrada en la cabecera: 1 2 3 4, con el tiempo de ahora en luna. */
export function Cuenta() {
  const preparando = usePantalla((s) => s.preparando);
  const cuenta = usePantalla((s) => s.cuenta);
  return (
    <span id="cuenta" role="status" className="whitespace-nowrap">
      {cuenta != null ? (
        <>
          <span className="sr-only">Cuenta de entrada: {cuenta}</span>
          <span
            aria-hidden
            className="ml-4 inline-flex items-baseline gap-3 font-display text-[clamp(30px,4.4vw,42px)] leading-none max-[620px]:ml-2.5 max-[620px]:gap-2.5 max-[620px]:text-[28px] apaisada:text-[28px]"
          >
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={cn(
                  "inline-block",
                  n == cuenta
                    ? "text-moon motion-safe:animate-[latido_0.5s_ease-out]"
                    : n < cuenta
                      ? "text-ink/70"
                      : "text-ink/30",
                )}
              >
                {n}
              </span>
            ))}
          </span>
        </>
      ) : (
        preparando && "Preparando el sonido…"
      )}
    </span>
  );
}

/** Si el navegador no deja arrancar el sonido: volver a probar, sobre el mástil. */
export function SinSonido() {
  const trabado = usePantalla((s) => s.trabado);
  if (!trabado) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center">
      <div
        role="alert"
        className="pointer-events-auto mx-4 max-w-sm rounded-2xl bg-deep/95 px-5 py-4 text-center shadow-xl ring-1 ring-line"
      >
        <p className="mb-1 font-semibold text-moon">El sonido no arrancó</p>
        <p className="mb-3 text-[15px] text-ink/90">
          El navegador todavía no deja reproducir audio. Probá de nuevo; si
          sigue igual, revisá que la pestaña no esté silenciada.
        </p>
        <div className="flex justify-center gap-2">
          <Button
            type="button"
            variant="coral"
            size="pildora"
            onClick={() => acciones.reintentarAudio()}
          >
            Reintentar
          </Button>
          <Button
            type="button"
            variant="campo"
            size="pildora"
            onClick={() => acciones.tocar()}
          >
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * En qué parte de la vuelta estamos: en Frases (y en el solo por turnos) la
 * página toca dos compases y vos dos. null si no hay turnos.
 */
export function faseDe(
  modo: string,
  quien: string,
  progreso: number,
): { tuya: boolean; compas: number } | null {
  if (progreso < 0) return null;
  if (modo != "preg" && !(modo == "solo" && quien == "turno")) return null;
  return { tuya: progreso >= 32, compas: ((progreso >> 4) & 1) + 1 };
}

/**
 * En Libre: cuánto falta para la próxima consigna, como se lee en su
 * recuadro, o "" si la banda no anda. Cada vuelta tiene cuatro compases.
 */
export function cuentaDeConsigna(vueltas: number, progreso: number): string {
  if (progreso < 0) return "";
  const n = vueltas * 4 - Math.floor(progreso / 16);
  return n <= 1 ? "Otra en el próximo compás" : `Otra en ${n} compases`;
}

/** La consigna que corre, con la fase y el compás, debajo de los compases. */
export function Consigna({ className }: { className?: string }) {
  const consigna = usePantalla((s) => s.consigna);
  const progreso = usePantalla((s) => s.progreso);
  const vueltas = usePantalla((s) => s.vueltasConsigna);
  const modo = useZapada((s) => s.mode);
  const quien = useZapada((s) => s.who);
  const visibles = useZapada((s) => s.cns);
  if (!consigna) return null;
  if (modo == "libre" && !visibles) return null;
  if (modo != "libre" && modo != "preg" && modo != "solo") return null;
  const fase = faseDe(modo, quien, progreso);
  const cuenta = modo == "libre" ? cuentaDeConsigna(vueltas, progreso) : "";
  // lo que se anuncia: solo cambia con la consigna o con el turno, no con
  // cada compás
  const anuncio = [
    fase && (fase.tuya ? "Tu turno" : "Escuchá"),
    consigna.titulo,
    consigna.texto,
  ]
    .filter(Boolean)
    .join(". ");
  return (
    <div
      id="consigna"
      className={cn(
        "pointer-events-auto w-[min(360px,100%)] rounded-2xl bg-deep/85 px-3.5 py-2.5 text-[15px] leading-snug shadow-lg max-[620px]:px-3 max-[620px]:py-2 max-[620px]:text-sm apaisada:px-3 apaisada:py-2 apaisada:text-sm",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        {fase && (
          <span
            key={String(fase.tuya)}
            className={cn(
              "inline-flex flex-none items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold motion-safe:animate-[latido_0.5s_ease-out]",
              fase.tuya
                ? "bg-coral text-[#2b0f09]"
                : "bg-field text-ink ring-1 ring-ink/30",
            )}
          >
            {fase.tuya ? (
              <Guitar aria-hidden className="size-4" />
            ) : (
              <Ear aria-hidden className="size-4" />
            )}
            {fase.tuya ? "Tu turno" : "Escuchá"} · {fase.compas} de 2
          </span>
        )}
        <b className="min-w-0 flex-1 font-semibold text-moon">
          {consigna.titulo}
        </b>
        {cuenta && (
          // cambia con cada compás: no se anuncia cada vez
          <span aria-hidden className="flex-none text-sm text-ink/70">
            {cuenta}
          </span>
        )}
        {modo == "libre" && (
          <button
            type="button"
            aria-label="Ocultar las consignas"
            title="Ocultar las consignas (vuelven desde Ajustes > Notas)"
            className="-my-1 -mr-1.5 inline-flex size-8 min-h-0 flex-none items-center justify-center rounded-full bg-transparent p-0 text-ink/70 hover:bg-field hover:text-ink"
            onClick={() => cambiar({ cns: false })}
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
      {consigna.texto && (
        <p className="mt-0.5 text-ink/90 max-[620px]:hidden apaisada:hidden">
          {consigna.texto}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </div>
  );
}
