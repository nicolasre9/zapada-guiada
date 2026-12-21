import { describe, expect, it } from "vitest";

import type { Medida } from "@/audio";

import {
  OidoDeLaApp,
  tapaLaGuitarra,
  type DependenciasOido,
  type Entrada,
} from "./oido";

const crear = (o: Partial<DependenciasOido> & { error?: string } = {}) => {
  const log: string[] = [];
  const fases: string[] = [];
  let t = 0;
  const panel = { v: null as string | null };
  const S = { dev: "placa", parl: 0, gate: -50 };
  let entrada!: Omit<Entrada, "abierta"> & {
    abierta: boolean;
    medir: (m: Medida) => void;
    desconectar: () => void;
  };
  const oido = new OidoDeLaApp({
    puede: true,
    estado: () => S,
    audio: () => ({}) as AudioContext,
    reloj: () => t,
    tapada: () => false,
    paginaSuena: () => false,
    mudo: () => false,
    hayNotaAnterior: () => true,
    alNota: (e) => log.push("nota " + e.m),
    alBend: (e) => log.push("bend " + e.m),
    alVibrato: () => log.push("vibrato"),
    oyo: (m) => log.push("oyo " + m),
    senalBaja: (b) => log.push("baja " + b),
    mostrar: (x) => {
      fases.push(x.fase);
      log.push("mostrar " + (x.escuchando ?? "-") + " " + x.mensaje);
    },
    nivel: () => {},
    dispositivos: (l, a) => log.push("dispositivos " + l.length + " " + a),
    olvidarDispositivo: () => (S.dev = ""),
    panelDeGuitarra: () => panel.v == "ps1",
    afinadorAbierto: () => panel.v == "pt1",
    abrirAjustes: () => log.push("ajustes"),
    afinador: {
      abrir: () => log.push("af abrir"),
      escuchando: () => log.push("af escuchando"),
      sinMicrofono: (e) => log.push("af sin " + e),
      oir: (a) => log.push("af " + Math.round(a.f)),
    },
    pararBanda: () => log.push("parar"),
    crearEntrada: (medir, desconectar) =>
      (entrada = {
        abierta: false,
        medir,
        desconectar,
        async abrir() {
          if (o.error) return { error: o.error };
          this.abierta = true;
          return {
            error: "",
            volvioAlSistema: true,
            dispositivos: [{ id: "a", nombre: "A" }],
            actual: "a",
          };
        },
        configurar() {},
        cerrar() {
          this.abierta = false;
          log.push("cerrar");
        },
      }) as never,
    ...o,
  });
  // una nota firme: muchas medidas con la misma altura y un ataque al principio
  const tocar = (m: number, medidas = 12) => {
    for (let k = 0; k < medidas; k++) {
      t += 0.015;
      const f = 440 * 2 ** ((m - 69) / 12);
      oido.medir({
        f,
        c: 0.95,
        rms: 0.05,
        ahora: k ? 0.05 : 0.3,
        agudos: 0.01,
      } as Medida);
    }
  };
  const silencio = (medidas = 12) => {
    for (let k = 0; k < medidas; k++) {
      t += 0.015;
      oido.medir({
        f: 0,
        c: 0.1,
        rms: 0.0005,
        ahora: 0.0005,
        agudos: 0,
      } as Medida);
    }
  };
  return {
    oido,
    log,
    fases,
    S,
    panel,
    tocar,
    silencio,
    entrada: () => entrada,
  };
};

describe("el oído", () => {
  it("escucharme: abre la entrada, avisa y reconoce las notas", async () => {
    const { oido, log, S, tocar } = crear();
    await oido.alternar();
    expect(oido.escuchando).toBe(true);
    expect(oido.abierta).toBe(true);
    expect(log).toContain("dispositivos 1 a");
    expect(S.dev).toBe(""); // la placa elegida ya no estaba
    expect(log.at(-1)).toBe("mostrar true Escuchando. Tocá una nota por vez.");
    tocar(64);
    expect(log.filter((l) => l.startsWith("nota"))).toEqual(["nota 64"]);
    await oido.alternar();
    expect(oido.escuchando).toBe(false);
    expect(log).toContain("cerrar");
  });

  it("sin permiso: lo dice y abre Ajustes", async () => {
    const { oido, log } = crear({ error: "No hay permiso" });
    await oido.alternar();
    expect(oido.escuchando).toBe(false);
    expect(log.slice(-2)).toEqual(["mostrar false No hay permiso", "ajustes"]);
  });

  it("sin micrófono en el navegador, abre Ajustes", async () => {
    const { oido, log } = crear({ puede: false });
    await oido.alternar();
    expect(log).toEqual(["ajustes"]);
  });

  it("no escucha mientras suena la guitarra de la página, ni un rato después", async () => {
    let suena = true;
    const { oido, log, tocar, silencio } = crear({ paginaSuena: () => suena });
    await oido.alternar();
    tocar(64);
    suena = false;
    silencio(5);
    tocar(67);
    expect(log.filter((l) => l.startsWith("nota"))).toEqual([]);
    silencio(30);
    tocar(69);
    expect(log.filter((l) => l.startsWith("nota"))).toEqual(["nota 69"]);
  });

  it("el afinador usa la misma entrada y para la banda", async () => {
    const { oido, log, panel, tocar } = crear();
    panel.v = "pt1";
    await oido.afinador(true);
    expect(log.slice(0, 2)).toEqual(["parar", "af abrir"]);
    expect(log.at(-1)).toBe("af escuchando");
    tocar(45, 2);
    expect(log.at(-1)).toBe("af 110");
    panel.v = null;
    await oido.afinador(false);
    expect(oido.afinando).toBe(false);
    expect(oido.abierta).toBe(false);
  });

  it("si la entrada se desconecta, deja de escuchar", async () => {
    const { oido, log, entrada } = crear();
    await oido.alternar();
    entrada().desconectar();
    expect(oido.escuchando).toBe(false);
    expect(log.at(-1)).toBe("mostrar false La entrada se desconectó.");
  });

  it("dice en qué anda: pidiendo permiso, escuchando, apagado o con error", async () => {
    const { oido, fases, entrada } = crear();
    await oido.alternar();
    expect(fases).toEqual(["pidiendo", "escuchando"]);
    await oido.alternar();
    expect(fases.at(-1)).toBe("apagado");
    await oido.alternar();
    entrada().desconectar();
    expect(fases.at(-1)).toBe("error");
    const sinPermiso = crear({ error: "No hay permiso" });
    await sinPermiso.oido.alternar();
    expect(sinPermiso.fases).toEqual(["pidiendo", "error"]);
  });

  it("avisa cuando hace rato que no llega nada, y cuando vuelve", async () => {
    const { oido, log, tocar, silencio } = crear();
    await oido.alternar();
    silencio(100); // 1,5 s: todavía no
    expect(log).not.toContain("baja true");
    silencio(250);
    expect(log.filter((l) => l.startsWith("baja"))).toEqual(["baja true"]);
    tocar(64);
    expect(log.filter((l) => l.startsWith("baja"))).toEqual([
      "baja true",
      "baja false",
    ]);
  });

  it("con el mapa apagado igual avisa que te oyó, pero no muestra la nota", async () => {
    const { oido, log, tocar } = crear({ mudo: () => true });
    await oido.alternar();
    tocar(64);
    expect(log).toContain("oyo 64");
    expect(log.filter((l) => l.startsWith("nota"))).toEqual([]);
  });

  it("reabrir conserva lo que estaba escuchando", async () => {
    const { oido, log } = crear();
    await oido.reabrir();
    expect(log).toEqual([]);
    await oido.alternar();
    await oido.reabrir();
    expect(oido.escuchando).toBe(true);
    expect(oido.abierta).toBe(true);
  });
});

describe("cuándo la página tapa tu guitarra", () => {
  const S = (o = {}) => ({
    mode: "preg",
    bpm: 100,
    len: 0,
    tec: { h: 1, p: 1, s: 1, v: 1 },
    ...o,
  });
  const T = (o = {}) => ({
    corriendo: true,
    marca: { tipo: "paso" as const, s: 40, t: 0, sp: 0.1 },
    improvisa: false,
    sonando: null,
    ...o,
  });
  it("parada, nunca; antes del primer paso, siempre", () => {
    expect(tapaLaGuitarra(T({ corriendo: false }), S())).toBe(false);
    expect(tapaLaGuitarra(T({ marca: null }), S())).toBe(true);
  });
  it("mientras improvisa o en el ejemplo del solo", () => {
    expect(tapaLaGuitarra(T({ improvisa: true }), S({ mode: "libre" }))).toBe(
      true,
    );
    expect(tapaLaGuitarra(T(), S({ mode: "solo", who: "ej" }))).toBe(true);
  });
  it("en Frases, mientras suena la pregunta", () => {
    expect(
      tapaLaGuitarra(
        T({ marca: { tipo: "paso", s: 64 + 10, t: 0, sp: 0.1 } }),
        S(),
      ),
    ).toBe(true);
    expect(tapaLaGuitarra(T(), S())).toBe(false);
    expect(
      tapaLaGuitarra(
        T({ marca: { tipo: "paso", s: 10, t: 0, sp: 0.1 } }),
        S({ mode: "libre" }),
      ),
    ).toBe(false);
  });
});
