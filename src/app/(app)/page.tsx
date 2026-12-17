import { Zapada } from "@/components/app/Zapada";
import { Paneles } from "@/components/paneles/Paneles";

// Los estilos de la app, tal como venían (pisan el reset de Tailwind); el
// rediseño los pasa a clases de Tailwind componente por componente.
import "./zapada.css";

/*
 * La app: la arma src/components/app/Zapada y la mueve la sesión
 * (src/motor/sesion), que publica en las tiendas de src/estado lo que muestra
 * cada componente. Los paneles (Ajustes, Afinador, Ayuda) se abren encima.
 */
export default function Home() {
  return (
    <>
      <Zapada />
      <Paneles />
    </>
  );
}
