import { Figtree, Marcellus } from "next/font/google";

/*
 * Las dos fuentes de la app, autoalojadas por next/font (no se pide nada a
 * Google desde el navegador). El layout raíz declara sus variables en <html>:
 * - --font-figtree: el texto y los controles.
 * - --font-marcellus: títulos y acordes.
 * Tanto Tailwind (globals.css) como el CSS de la app (zapada.css) las usan.
 */
export const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

export const marcellus = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marcellus",
});
