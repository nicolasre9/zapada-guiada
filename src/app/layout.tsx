import type { Metadata, Viewport } from "next";

import { figtree, marcellus } from "./fuentes";
import "./tokens.css";

/*
 * Layout raíz: deliberadamente neutro (sin reset ni estilos globales); solo
 * declara la paleta (tokens.css) y las fuentes (fuentes.ts) para todas las rutas.
 * - "/" monta la app original con su propio CSS (ver src/app/page.tsx).
 * - Las rutas nuevas viven en el grupo (app), que carga Tailwind y los tokens.
 * Así el reset de Tailwind no altera la app original mientras se migra.
 */

export const metadata: Metadata = {
  title: "Zapada guiada",
  description:
    "Para aprender a improvisar en guitarra sobre tus propias canciones.",
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#152a2c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${figtree.variable} ${marcellus.variable}`}>
      <body>{children}</body>
    </html>
  );
}
