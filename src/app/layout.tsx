import type { Metadata, Viewport } from "next";

/*
 * Layout raíz: deliberadamente neutro (sin CSS global).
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
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
