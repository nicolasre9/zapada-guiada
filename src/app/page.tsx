import { Paneles } from "@/components/paneles/Paneles";
import { legacyMarkup } from "@/legacy/markup";
import { MastilEnLaApp } from "@/legacy/MastilEnLaApp";
import { PantallaEnLaApp } from "@/legacy/PantallaEnLaApp";
import { ZapadaLegacy } from "@/legacy/ZapadaLegacy";

/*
 * La app original montada dentro de Next, mientras se migra por partes.
 * - Marcado: src/legacy/markup.ts
 * - Estilos: public/legacy/zapada.css
 * - Lógica:  src/motor/sesion.ts (arranca en el cliente cuando el marcado ya está
 *            en el DOM) y usa el núcleo tipado de src/core/ para lo ya migrado.
 * - Estado:  src/estado (Zustand); el mástil, la cabecera, la barra y los paneles ya son de React.
 */
export default function Home() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags -- CSS original sin pasar por Tailwind; solo carga en "/" */}
      <link rel="stylesheet" href="/legacy/zapada.css" precedence="default" />
      <div
        id="zapada"
        style={{ display: "contents" }}
        dangerouslySetInnerHTML={{ __html: legacyMarkup }}
      />
      <ZapadaLegacy />
      <MastilEnLaApp />
      <PantallaEnLaApp />
      <Paneles />
    </>
  );
}
