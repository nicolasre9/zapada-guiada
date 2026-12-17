import { Zapada } from "@/components/app/Zapada";
import { Paneles } from "@/components/paneles/Paneles";

/*
 * La app: la arma src/components/app/Zapada y la mueve la sesión
 * (src/motor/sesion), que publica en las tiendas de src/estado lo que muestra
 * cada componente. Los paneles (Ajustes, Afinador, Ayuda) se abren encima.
 * Lo que da por hecho en cada elemento está en globals.css (.zapada).
 */
export default function Home() {
  return (
    <div className="zapada">
      <Zapada />
      <Paneles />
    </div>
  );
}
