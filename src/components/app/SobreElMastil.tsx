"use client";

/*
 * Lo que se lee mirando el mástil mientras suena la banda: la cuenta de
 * entrada, al lado del acorde (así no tapa el mapa justo cuando se elige
 * dónde arrancar); el aviso de que el sonido no arranca, en el medio; y la
 * consigna con la fase y el compás, en el lugar de las tarjetas.
 */
import { Ear, Guitar, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePantalla } from "@/estado/pantalla";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";
import { cn } from "@/lib/utils";

import { faseDe } from "./fase";
import { CERRAR, TARJETA, TARJETA_FINA } from "./tarjeta";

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
 * En Libre: cuánto falta para la próxima consigna, como se lee en su
 * recuadro, o "" si la banda no anda. Cada vuelta tiene cuatro compases.
 */
export function cuentaDeConsigna(vueltas: number, progreso: number): string {
  if (progreso < 0) return "";
  const n = vueltas * 4 - Math.floor(progreso / 16);
  return n <= 1 ? "Otra en el próximo compás" : `Otra en ${n} compases`;
}

/** La consigna a la vista, si la hay (las de Libre se pueden ocultar). */
export function useConsigna() {
  const consigna = usePantalla((s) => s.consigna);
  const modo = useZapada((s) => s.mode);
  const visibles = useZapada((s) => s.cns);
  if (modo == "libre" ? !visibles : modo != "preg" && modo != "solo")
    return null;
  return consigna;
}

/**
 * Lo que se le anuncia a un lector de pantalla: cambia una sola vez por
 * consigna o por turno, no con cada compás. Está siempre en la página, porque
 * lo que aparece junto con su región no se anuncia.
 */
export function AnuncioDeConsigna() {
  const consigna = useConsigna();
  return (
    <p aria-live="polite" className="sr-only">
      {consigna &&
        [
          consigna.tuya != null && (consigna.tuya ? "Tu turno" : "Escuchá"),
          consigna.titulo,
          consigna.texto,
        ]
          .filter(Boolean)
          .join(". ")}
    </p>
  );
}

/**
 * La consigna que corre, con la fase y el compás. Va en el lugar de las
 * tarjetas (ver Cabecera.tsx): con `fina`, en dos renglones.
 */
export function Consigna({ fina }: { fina: boolean }) {
  const consigna = useConsigna();
  const progreso = usePantalla((s) => s.progreso);
  const vueltas = usePantalla((s) => s.vueltasConsigna);
  const modo = useZapada((s) => s.mode);
  const quien = useZapada((s) => s.who);
  if (!consigna) return null;
  const fase = faseDe(modo, quien, progreso);
  const cuenta = modo == "libre" ? cuentaDeConsigna(vueltas, progreso) : "";
  return (
    <div
      id="consigna"
      className={cn(TARJETA, fina ? TARJETA_FINA : "px-3.5 py-2.5")}
    >
      <div
        className={cn(
          "flex items-center gap-2",
          !fina && fase && "flex-wrap gap-y-1",
        )}
      >
        {fase && (
          <span
            key={String(fase.tuya)}
            className={cn(
              "inline-flex flex-none items-center gap-1.5 rounded-full px-2.5 text-sm leading-5 font-semibold motion-safe:animate-[latido_0.5s_ease-out]",
              fase.tuya
                ? "bg-coral text-[#2b0f09]"
                : "bg-field text-ink ring-1 ring-ink/30 ring-inset",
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
        <b className="min-w-0 flex-1 truncate font-semibold text-moon">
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
            className={cn(CERRAR, fina && "-my-2")}
            onClick={() => cambiar({ cns: false })}
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
      {consigna.texto && (
        <p
          title={consigna.texto}
          className={cn(
            "max-w-none text-ink/90",
            fina ? "truncate" : "mt-1 line-clamp-3",
          )}
        >
          {consigna.texto}
        </p>
      )}
    </div>
  );
}
