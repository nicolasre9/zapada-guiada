"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Mastil,
  type Efectos,
  type EstiloEnlaces,
  type NotaDelMastil,
} from "@/components/mastil/Mastil";
import { sugeridas, type Toque } from "@/components/mastil/enlaces";
import { VARIANTES, type VarianteId } from "@/components/mastil/geometria";
import { Button } from "@/components/ui/button";
import {
  Generador,
  TODAS_LAS_NOTAS,
  acorde,
  crearAzar,
  dificultad,
  kind,
  nombreAcorde,
  notacionDe,
  tema,
  type Evento,
} from "@/core";

type Motor = import("@/audio").MotorAudio;

const FUNCION = { r: "reposo", c: "color", t: "tensión" } as const;
const PRIMERO = 0;
const ULTIMO = 12;

/** Botones de una opción, con aria-pressed. */
function Opciones<const T extends string>(p: {
  titulo: string;
  valor: T;
  opciones: readonly (readonly [T, string])[];
  onCambio: (v: T) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-soft">{p.titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {p.opciones.map(([v, t]) => (
          <Button
            key={v}
            size="sm"
            variant={v == p.valor ? "default" : "outline"}
            aria-pressed={v == p.valor}
            onClick={() => p.onCambio(v)}
          >
            {t}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

export function LaboratorioMastil() {
  const [cancion, setCancion] = useState(0);
  const [compas, setCompas] = useState(0);
  const [variante, setVariante] = useState<VarianteId>("acostada");
  const [enlaces, setEnlaces] = useState<EstiloEnlaces>("renovados");
  const [efectos, setEfectos] = useState<Efectos>({
    onda: true,
    salto: true,
    brillo: true,
  });
  const [sonido, setSonido] = useState(true);
  const [toques, setToques] = useState<Toque[]>([]);
  const motor = useRef<Motor | null>(null);
  const tiempos = useRef<number[]>([]);

  // el generador del núcleo: semilla fija para que el render sea estable
  const g = useMemo(() => {
    const gen = new Generador(
      {
        song: tema(cancion),
        df: dificultad(5),
        tec: { h: 1, p: 1, s: 1, b: 1, v: 1 },
        lvl: 2,
        zona: "todo",
        ran: "todo",
        len: 0,
        mode: "libre",
      },
      crearAzar(1),
    );
    gen.actualizar();
    return gen;
  }, [cancion]);

  const song = g.estado.song;
  const nombres = notacionDe(song.k, "do");
  const c = acorde(song.c[compas % song.c.length]);
  const siguiente = acorde(song.c[(compas + 1) % song.c.length]);

  const notas: NotaDelMastil[] = useMemo(() => {
    const desc = (m: number, s: number, f: number, t: keyof typeof FUNCION) =>
      `${nombres.notas[m % 12]}, cuerda ${s}, ${f ? "traste " + f : "al aire"}, ${FUNCION[t]}`;
    const l: NotaDelMastil[] = g
      .notasSobre(c)
      .filter((n) => n.f >= PRIMERO && n.f <= ULTIMO)
      .map((n) => {
        const tipo = kind(n.m, c) as NotaDelMastil["tipo"];
        return {
          ...n,
          tipo,
          etiqueta: nombres.notas[n.m % 12],
          descripcion: desc(n.m, n.s, n.f, tipo),
        };
      });
    // destinos de las tensiones que no están en el mapa: se muestran punteados
    const hay = new Set(l.map((n) => n.i));
    for (const n of [...l])
      if (n.tipo == "t" && n.f > PRIMERO && !hay.has(n.i - 1)) {
        const z = TODAS_LAS_NOTAS[n.i - 1];
        const tipo = kind(z.m, c) as NotaDelMastil["tipo"];
        hay.add(z.i);
        l.push({
          ...z,
          tipo,
          fantasma: true,
          etiqueta: nombres.notas[z.m % 12],
          descripcion: desc(z.m, z.s, z.f, tipo) + ", resolución",
        });
      }
    return l;
  }, [g, c, nombres]);

  const ultima = notas.find((n) => n.i == toques[toques.length - 1]?.i);
  const sug = sugeridas(ultima, notas);

  // los reposos que vienen con el próximo acorde (para el texto)
  const proximo = nombreAcorde(siguiente, nombres.cifrado);

  useEffect(
    () => () => {
      tiempos.current.forEach(clearTimeout);
    },
    [],
  );

  async function sonar(m: number, d = 1.6) {
    if (!sonido) return;
    if (!motor.current) {
      const { MotorAudio } = await import("@/audio");
      motor.current = new MotorAudio();
    }
    const M = motor.current;
    M.iniciar();
    M.cuerda(m, M.ahora() + 0.005, d, 0.9, M.bus.li, 16, 0.6, d > 0.5);
  }

  function tocar(n: { i: number; m: number }, d?: number) {
    const v = notas.find((x) => x.i == n.i);
    void sonar(n.m, d);
    if (!v) return;
    setToques((t) =>
      [...t, { i: v.i, t: performance.now() / 1000, tipo: v.tipo }].slice(-14),
    );
  }

  /** Toca una frase generada por el núcleo sobre los acordes actuales. */
  function frase() {
    tiempos.current.forEach(clearTimeout);
    const sp = 15 / 84;
    const l: Evento[] = g.conVentana(compas, () => g.nuevaBase());
    for (const e of l)
      tiempos.current.push(
        window.setTimeout(
          () => tocar(e.n, Math.max(0.25, e.d * sp)),
          e.b * sp * 1000,
        ),
      );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-soft">
            {tema(cancion).n} · compás {(compas % song.c.length) + 1} de{" "}
            {song.c.length}
          </p>
          <p className="font-display text-3xl">
            {nombreAcorde(c, nombres.cifrado)}
            <span className="ml-3 text-base text-soft">después: {proximo}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCompas((x) => x + 1)}>
            Siguiente acorde
          </Button>
          <Button onClick={frase}>Tocar una frase</Button>
          <Button variant="ghost" onClick={() => setToques([])}>
            Limpiar
          </Button>
        </div>
      </div>

      <Mastil
        className="h-[min(26rem,62vh)] w-full"
        notas={notas}
        primerTraste={PRIMERO}
        ultimoTraste={ULTIMO}
        toques={toques}
        sugeridas={sug}
        variante={variante}
        efectos={efectos}
        enlaces={enlaces}
        onTocar={(n) => tocar(n)}
      />

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {ultima
          ? `${ultima.etiqueta} sobre ${nombreAcorde(c, nombres.cifrado)}: ${FUNCION[ultima.tipo]}. ` +
            (sug.length
              ? ultima.tipo == "t"
                ? "Resolvé un traste más abajo."
                : "Las notas con halo son buenas para seguir."
              : "")
          : "Tocá las notas del mástil, o probá con una frase."}
      </p>

      <div className="grid gap-6 rounded-xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Opciones
          titulo="Mástil"
          valor={variante}
          opciones={Object.entries(VARIANTES).map(
            ([k, v]) => [k as VarianteId, v.nombre] as const,
          )}
          onCambio={setVariante}
        />
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-soft">Al tocar</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["onda", "Onda"],
                ["salto", "Salto"],
                ["brillo", "Brillo"],
              ] as const
            ).map(([k, t]) => (
              <Button
                key={k}
                size="sm"
                variant={efectos[k] ? "default" : "outline"}
                aria-pressed={efectos[k]}
                onClick={() => setEfectos((e) => ({ ...e, [k]: !e[k] }))}
              >
                {t}
              </Button>
            ))}
          </div>
        </fieldset>
        <Opciones
          titulo="Enlaces"
          valor={enlaces}
          opciones={
            [
              ["renovados", "Renovados"],
              ["clasicos", "Como hoy"],
            ] as const
          }
          onCambio={setEnlaces}
        />
        <Opciones
          titulo="Canción"
          valor={String(cancion)}
          opciones={[0, 3, 7, 12].map((i) => [String(i), tema(i).n] as const)}
          onCambio={(v) => {
            setCancion(+v);
            setCompas(0);
            setToques([]);
          }}
        />
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-soft">Sonido</legend>
          <Button
            size="sm"
            variant={sonido ? "default" : "outline"}
            aria-pressed={sonido}
            onClick={() => setSonido((x) => !x)}
          >
            {sonido ? "Con sonido" : "Sin sonido"}
          </Button>
        </fieldset>
      </div>
      <p className="text-sm text-muted-foreground">
        {VARIANTES[variante].detalle}
      </p>
    </div>
  );
}
