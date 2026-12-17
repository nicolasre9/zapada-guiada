import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ERRORES_ENTRADA,
  EntradaGuitarra,
  errorDeEntrada,
  suavizarNivel,
} from "./entrada";

const oido = vi.hoisted(() => ({
  configurar: vi.fn(),
  cerrar: vi.fn(),
  falla: false,
}));
vi.mock("./oido-worklet", () => ({
  abrirOido: vi.fn(async () => {
    if (oido.falla) throw new Error("sin worklet");
    return { configurar: oido.configurar, cerrar: oido.cerrar };
  }),
}));

/** Una pista de audio falsa. */
function pista(deviceId: string) {
  return {
    stop: vi.fn(),
    onended: null as null | (() => void),
    getSettings: () => ({ deviceId }),
  };
}

/** Un navegador con estas entradas; pedir una que no está, falla. */
function navegador(ids: string[], error?: string) {
  const pedidos: (string | undefined)[] = [];
  const pistas: ReturnType<typeof pista>[] = [];
  vi.stubGlobal("navigator", {
    mediaDevices: {
      getUserMedia: vi.fn(
        async (c: { audio: { deviceId?: { exact: string } } }) => {
          const id = c.audio.deviceId?.exact;
          pedidos.push(id);
          if (error) throw Object.assign(new Error(error), { name: error });
          if (id && !ids.includes(id))
            throw Object.assign(new Error("no"), {
              name: "OverconstrainedError",
            });
          const p = pista(id ?? ids[0]);
          pistas.push(p);
          return { getAudioTracks: () => [p], getTracks: () => [p] };
        },
      ),
      enumerateDevices: async () => [
        ...ids.map((id, i) => ({
          kind: "audioinput",
          deviceId: id,
          label: i ? "" : "Placa",
        })),
        { kind: "audiooutput", deviceId: "x", label: "Parlantes" },
      ],
    },
  });
  return { pedidos, pistas };
}

const ctx = {
  createMediaStreamSource: () => ({ disconnect: vi.fn() }),
} as unknown as AudioContext;

const opciones = {
  dispositivo: "",
  ecos: false,
  umbral: 0.01,
  afinador: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  oido.falla = false;
});

describe("entrada de la guitarra", () => {
  it("abre la entrada, lista las que hay y avisa si se desconecta", async () => {
    const { pistas } = navegador(["a", "b"]);
    const fuera = vi.fn();
    const e = new EntradaGuitarra(() => {}, fuera);
    const r = await e.abrir(ctx, opciones);
    expect(r).toEqual({
      error: "",
      volvioAlSistema: false,
      dispositivos: [
        { id: "a", nombre: "Placa" },
        { id: "b", nombre: "Entrada 2" },
      ],
      actual: "a",
    });
    expect(e.abierta).toBe(true);
    expect(oido.configurar).toHaveBeenCalledWith(0.01, false);
    pistas[0].onended?.();
    expect(fuera).toHaveBeenCalled();
    e.cerrar();
    expect(e.abierta).toBe(false);
    expect(pistas[0].stop).toHaveBeenCalled();
    expect(oido.cerrar).toHaveBeenCalled();
  });

  it("si la entrada elegida ya no está, abre la del sistema", async () => {
    const { pedidos } = navegador(["a"]);
    const e = new EntradaGuitarra(
      () => {},
      () => {},
    );
    const r = await e.abrir(ctx, { ...opciones, dispositivo: "vieja" });
    expect(pedidos).toEqual(["vieja", undefined]);
    expect(r).toMatchObject({ error: "", volvioAlSistema: true });
  });

  it("dice por qué no pudo abrir", async () => {
    navegador(["a"], "NotAllowedError");
    const e = new EntradaGuitarra(
      () => {},
      () => {},
    );
    expect(await e.abrir(ctx, opciones)).toEqual({
      error: ERRORES_ENTRADA.permiso,
    });
    expect(e.abierta).toBe(false);

    navegador(["a"]);
    oido.falla = true;
    expect(await e.abrir(ctx, opciones)).toEqual({
      error: ERRORES_ENTRADA.oido,
    });
    expect(e.abierta).toBe(false);

    expect(errorDeEntrada({ name: "NotFoundError" })).toBe(
      ERRORES_ENTRADA.ninguna,
    );
    expect(errorDeEntrada(new Error("x"))).toBe(ERRORES_ENTRADA.ocupada);
  });

  it("el nivel sube rápido y baja despacio", () => {
    const sube = suavizarNivel(-60, 0.1); // -20 dB
    expect(sube).toBeCloseTo(-36, 0);
    const baja = suavizarNivel(-20, 0.001); // -60 dB
    expect(baja).toBeCloseTo(-24.8, 0);
  });
});
