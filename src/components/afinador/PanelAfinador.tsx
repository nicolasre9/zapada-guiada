"use client";

/*
 * El contenido del panel del Afinador: la aguja, las seis cuerdas (tocás una
 * para escuchar su nota o fijarla) y la afinación. Usa las clases de la app
 * original. La lógica está en src/estado/afinador.
 */
import { Segmentado } from "@/components/ajustes/controles";
import { NOTAS_SOSTENIDOS } from "@/core";
import {
  AFINACIONES,
  alturas,
  cambioDeAfinacion,
  elegirCuerda,
  esAfinacion,
  useAfinador,
} from "@/estado/afinador";
import { useMicrofono } from "@/estado/microfono";
import { acciones } from "@/estado/puente";
import { cambiar, useZapada } from "@/estado/zapada";

const OPCIONES = Object.entries(AFINACIONES).map(([k, [n]]) => [k, n] as const);

/** Las rayitas del dial, de -50 a +50 cents. */
const RAYAS = Array.from({ length: 21 }, (_, k) => {
  const c = -50 + k * 5;
  const a = (c / 50) * 1.05;
  const l = c % 25 ? 9 : 18;
  return {
    c,
    x1: 195 + Math.sin(a) * 178,
    y1: 196 - Math.cos(a) * 178,
    x2: 195 + Math.sin(a) * (178 - l),
    y2: 196 - Math.cos(a) * (178 - l),
  };
});

export function PanelAfinador() {
  const a = useAfinador((s) => s);
  const puede = useMicrofono((s) => s.puede);
  const guardada = useZapada((s) => s.afin);
  const afin = esAfinacion(guardada) ? guardada : "est";
  const A = alturas();
  const ayuda = a.sinMicrofono
    ? a.sinMicrofono +
      " Mientras tanto, tocá una cuerda para escuchar la referencia."
    : puede
      ? "Tocá una cuerda al aire y la reconoce sola. Si está muy lejos de su nota, elegila acá: escuchás la referencia y queda fija."
      : "Tocá una para escuchar la referencia y afiná de oído. La aguja necesita el micrófono: funciona en zapada-guiada.vercel.app.";

  return (
    <div className="bd">
      <section id="tu">
        <svg
          id="tg"
          viewBox="0 0 390 142"
          role="img"
          aria-label="Aguja del afinador"
        >
          {RAYAS.map((r) => (
            <line
              key={r.c}
              x1={r.x1}
              y1={r.y1}
              x2={r.x2}
              y2={r.y2}
              stroke={r.c ? "#7fa9a9" : "#f7dfc2"}
              strokeWidth={r.c ? 2 : 4}
              strokeLinecap="round"
            />
          ))}
          <text x="46" y="136">
            baja
          </text>
          <text x="344" y="136">
            alta
          </text>
          <g
            style={{
              transformOrigin: "195px 196px",
              transition: "transform .12s linear",
              transform: `rotate(${a.aguja}deg)`,
            }}
          >
            <path
              d="M195 46L201 122H189Z"
              fill={
                a.cuerda == null ? "#a9bcbb" : a.afinada ? "#f7dfc2" : "#f0826a"
              }
            />
          </g>
        </svg>
        <div id="tnn">
          {a.nota}
          {a.cuerda != null && <small>{a.cuerda}ª</small>}
        </div>
        <p id="tmsg" aria-live="polite">
          {a.mensaje}
        </p>
        <p id="thz">{a.detalle}</p>
      </section>
      <section>
        <div id="tcs">
          {[5, 4, 3, 2, 1, 0].map((i) => {
            const nota = NOTAS_SOSTENIDOS[A[i] % 12];
            const lista = a.listas.includes(i);
            return (
              <button
                key={i}
                type="button"
                aria-pressed={a.fija == i}
                className={lista ? "ok" : undefined}
                aria-label={`${i + 1}ª cuerda, ${nota}${lista ? ", lista" : ""}`}
                onClick={() => {
                  const m = elegirCuerda(i, performance.now() / 1000);
                  if (m != null) acciones.oirCuerda(m);
                }}
              >
                <b>{nota}</b>
                <span>{lista ? "" : `${i + 1}ª`}</span>
              </button>
            );
          })}
        </div>
        <p className="m" id="tay">
          {ayuda}
        </p>
      </section>
      <section>
        <div className="f">
          <span>Afinación</span>
          <Segmentado
            id="afin"
            etiqueta="Afinación"
            valor={afin}
            opciones={OPCIONES}
            onCambio={(v) => {
              cambiar({ afin: v });
              cambioDeAfinacion(acciones.afinadorOyendo());
            }}
          />
          <p>Las posiciones del mapa y la banda están en afinación estándar.</p>
        </div>
      </section>
    </div>
  );
}
