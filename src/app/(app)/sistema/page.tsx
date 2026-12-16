import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sistema de diseño · Zapada guiada",
  robots: { index: false },
};

const COLORES = [
  ["sea", "Mar", "Fondo general"],
  ["deep", "Profundo", "Paneles y tarjetas"],
  ["field", "Campo", "Botones y controles"],
  ["ink", "Tinta", "Texto"],
  ["soft", "Suave", "Texto secundario"],
  ["moon", "Luna", "Reposo, selección, acción principal"],
  ["aqua", "Agua", "Notas sugeridas"],
  ["coral", "Coral", "Tensión y Empezar"],
] as const;

/* Referencia viva de tokens y componentes. Crece a medida que se migran partes de la app. */
export default function SistemaPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-12 px-6 py-12">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-soft">Zapada guiada</p>
        <h1 className="font-display text-5xl">Sistema de diseño</h1>
        <p className="max-w-prose text-muted-foreground">
          Colores, tipografía y componentes base. Todo componente nuevo se arma
          con estos tokens.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-3xl">Colores</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLORES.map(([token, nombre, uso]) => (
            <li
              key={token}
              className="overflow-hidden rounded-xl border bg-card"
            >
              <div
                className="h-16 border-b"
                style={{ background: `var(--${token})` }}
              />
              <div className="p-3">
                <p className="font-semibold">{nombre}</p>
                <p className="text-sm text-soft">
                  <code>{token}</code> · {uso}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl">Tipografía</h2>
        <p className="font-display text-4xl">
          Marcellus para títulos y acordes
        </p>
        <p className="text-lg">
          Figtree para el texto y los controles: clara y legible a cualquier
          tamaño.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl">Botones</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button className="h-13 rounded-full bg-coral px-7 text-lg text-[#2b0f09] hover:bg-coral/90">
            Empezar
          </Button>
          <Button className="rounded-full">Principal</Button>
          <Button variant="secondary" className="rounded-full">
            Secundario
          </Button>
          <Button variant="outline" className="rounded-full">
            Contorno
          </Button>
          <Button variant="ghost" className="rounded-full">
            Fantasma
          </Button>
          <Button disabled className="rounded-full">
            Deshabilitado
          </Button>
        </div>
      </section>
    </main>
  );
}
