import { Figtree, Marcellus } from "next/font/google";

import "../globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

const marcellus = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marcellus",
});

/* Layout de las rutas nuevas: Tailwind, tokens de marca y fuentes autoalojadas. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div
      className={`${figtree.variable} ${marcellus.variable} min-h-dvh bg-background font-sans text-foreground`}
    >
      {children}
    </div>
  );
}
