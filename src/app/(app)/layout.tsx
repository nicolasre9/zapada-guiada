import "../globals.css";

/* Layout de las rutas nuevas: Tailwind con los tokens de marca (las fuentes y la paleta vienen del layout raíz). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh bg-background font-sans text-foreground">
      {children}
    </div>
  );
}
