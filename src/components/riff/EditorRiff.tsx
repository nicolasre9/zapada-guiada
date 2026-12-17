"use client";

/*
 * El editor del riff (modo Riff): ritmo, dibujo, remate y toque, la nota
 * elegida en la tablatura, volver al anterior y los riffs guardados. Usa las
 * clases de la app original (#rf .p, .seg, .l) para verse igual; la sección
 * se muestra solo en el modo Riff (lo decide el CSS).
 */
import { CANTIDADES, DIBUJOS, REMATES, TOQUES, type Riff } from "@/core";
import { acciones } from "@/estado/puente";
import { mismoRiff, useRiff, type AjusteRiff } from "@/estado/riff";
import { useZapada } from "@/estado/zapada";

const DIBUJO = Object.entries(DIBUJOS).map(
  ([id, [nombre]]) => [id, nombre] as const,
);

export function EditorRiff() {
  const riff = useZapada((s) => s.riff);
  if (!riff) return null;
  return (
    <>
      <NotaElegida />
      <Opciones
        titulo="Ritmo"
        k="n"
        riff={riff}
        lista={CANTIDADES}
        otro={["Otro ritmo", acciones.otroRitmo]}
      />
      <Opciones
        titulo="Dibujo"
        k="d"
        riff={riff}
        lista={DIBUJO}
        otro={["Otro dibujo", acciones.otroDibujo]}
        texto={DIBUJOS[riff.d][1]}
      />
      <Opciones titulo="Remate" k="e" riff={riff} lista={REMATES} />
      <Opciones titulo="Toque" k="q" riff={riff} lista={TOQUES} />
      <Historia riff={riff} />
      <Guardados riff={riff} />
    </>
  );
}

function NotaElegida() {
  const { nota, corriendo } = useRiff((s) => s);
  if (corriendo) return <div className="l" style={{ marginTop: 0 }} />;
  return (
    <div className="l" style={{ marginTop: 0 }}>
      {nota ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
          }}
        >
          <b>{nota.texto}</b>
          <button type="button" onClick={() => acciones.moverNotaRiff(-1)}>
            Más grave
          </button>
          <button type="button" onClick={() => acciones.moverNotaRiff(1)}>
            Más aguda
          </button>
          <button type="button" onClick={() => acciones.silenciarNotaRiff()}>
            {nota.muda ? "Que suene" : "Silenciar"}
          </button>
        </div>
      ) : (
        <p>Para cambiar una sola nota, tocala en la tablatura.</p>
      )}
    </div>
  );
}

function Opciones({
  titulo,
  k,
  riff,
  lista,
  otro,
  texto,
}: {
  titulo: string;
  k: AjusteRiff;
  riff: Riff;
  lista: readonly (readonly [string | number, string])[];
  otro?: [string, () => void];
  texto?: string;
}) {
  return (
    <div className="p">
      <b>{titulo}</b>
      <div className="seg" role="group" aria-label={titulo}>
        {lista.map(([v, nombre]) => (
          <button
            key={v}
            type="button"
            aria-pressed={riff[k] == v}
            onClick={() => acciones.cambiarRiff(k, v)}
          >
            {nombre}
          </button>
        ))}
      </div>
      {otro && (
        <button type="button" className="x" onClick={otro[1]}>
          {otro[0]}
        </button>
      )}
      {texto && <p>{texto}</p>}
    </div>
  );
}

function Historia({ riff }: { riff: Riff }) {
  const hayAnterior = useRiff((s) => s.hayAnterior);
  return (
    <div className="l">
      <button
        type="button"
        disabled={!hayAnterior}
        onClick={() => acciones.volverRiff()}
      >
        Volver al anterior
      </button>
      <button type="button" onClick={() => acciones.guardarRiff()}>
        Guardar riff
      </button>
      <label className="ck">
        <input
          type="checkbox"
          checked={!!riff.sg}
          onChange={(e) => acciones.cambiarRiff("sg", e.target.checked ? 1 : 0)}
        />
        Sigue los acordes
      </label>
    </div>
  );
}

function Guardados({ riff }: { riff: Riff }) {
  const guardados = useZapada((s) => s.rfs);
  const actual = guardados.some((x) => mismoRiff(x.r, riff));
  return (
    <div className="l">
      <div className="seg" role="group" aria-label="Riffs guardados">
        {guardados.map((x, i) => (
          <button
            key={x.n}
            type="button"
            aria-pressed={mismoRiff(x.r, riff)}
            onClick={() => acciones.elegirRiffGuardado(i)}
          >
            {x.n}
          </button>
        ))}
      </div>
      {actual && (
        <button
          type="button"
          className="x"
          onClick={() => acciones.borrarRiffGuardado()}
        >
          Borrar este
        </button>
      )}
    </div>
  );
}
