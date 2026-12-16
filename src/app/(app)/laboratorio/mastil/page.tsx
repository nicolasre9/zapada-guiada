import type { Metadata } from "next";

import { LaboratorioMastil } from "./LaboratorioMastil";

export const metadata: Metadata = {
  title: "Laboratorio del mástil · Zapada guiada",
  robots: { index: false },
};

/* Prueba de la etapa 4: el mástil en 2.5D, efectos al tocar y enlaces nuevos. */
export default function LaboratorioMastilPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-soft">Laboratorio</p>
        <h1 className="font-display text-5xl">El mástil</h1>
        <p className="max-w-prose text-muted-foreground">
          Variantes para el mástil nuevo: discos acostados en 2.5D, lo que pasa
          al tocar una nota y cómo se enlazan las notas tocadas con las que
          conviene tocar después. Elegí la combinación que más te guste.
        </p>
      </header>
      <LaboratorioMastil />
    </main>
  );
}
