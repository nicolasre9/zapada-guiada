import type { Metadata, Viewport } from "next";

import { figtree, marcellus } from "./fuentes";
import "./tokens.css";

/*
 * Layout raíz: deliberadamente neutro (sin reset ni estilos globales); solo
 * declara la paleta (tokens.css) y las fuentes (fuentes.ts) para todas las rutas.
 * - Las rutas viven en el grupo (app), que carga Tailwind y los tokens;
 *   "/" es la app, que suma sus estilos de antes (zapada.css, ver page.tsx).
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
