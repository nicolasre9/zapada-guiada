import Script from "next/script";

import { legacyMarkup } from "@/legacy/markup";

/*
 * Etapa 1: la app original montada tal cual dentro de Next.
 * - Marcado: src/legacy/markup.ts
 * - Estilos: public/legacy/zapada.css
 * - Lógica:  public/legacy/zapada.js (se ejecuta una vez que el marcado está en el DOM)
 * En las etapas siguientes esto se reemplaza, de a partes, por módulos y componentes.
 */
export default function Home() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-page-custom-font -- se migra a next/font en la etapa 4 */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Figtree:wght@400;500;600;700&display=swap"
        precedence="default"
      />
      {/* eslint-disable-next-line @next/next/no-css-tags -- CSS original sin pasar por Tailwind; solo carga en "/" */}
      <link rel="stylesheet" href="/legacy/zapada.css" precedence="default" />
      <div
        id="zapada"
        style={{ display: "contents" }}
        dangerouslySetInnerHTML={{ __html: legacyMarkup }}
      />
      <Script src="/legacy/zapada.js" strategy="afterInteractive" />
    </>
  );
}
