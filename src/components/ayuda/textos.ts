/*
 * Los textos del panel de Ayuda: qué se hace en cada modo y las técnicas de
 * la mano izquierda, con su dibujo. Los textos traen <b> para resaltar.
 */
import { MAX_TOMAS } from "@/estado/tomas";
import type { Modo } from "@/estado/zapada";

export interface AyudaModo {
  titulo: string;
  intro: string;
  /** Cada paso puede traer <b> para resaltar. */
  pasos: string[];
}

export const AYUDA_MODOS: Record<Modo, AyudaModo> = {
  libre: {
    titulo: "Improvisar libre",
    intro:
      "La banda suena en loop y vos tocás lo que quieras, en la pantalla o en tu guitarra.",
    pasos: [
      "Dale a <b>Empezar</b> y mirá qué cuerdas bajan: ahí podés descansar.",
      "Tocá pocas notas y dejá silencios. Una <b>frase</b> es una idea corta que empieza, dice algo y para, como una oración.",
      "Todo lo que tocás en la pantalla o, con el micrófono, en tu guitarra, y lo que improvisa la página, se va anotando solo en la tablatura de abajo. Si te gusta, <b>Guardar toma</b>; si no, seguí tocando. El botón <b>Tablatura</b> la muestra o la esconde.",
      "Cada ocho compases aparece una <b>consigna</b>. Es opcional: cambiala con Otra consigna.",
      "<b>Que improvise</b> hace que la página toque sola por todo el mástil. Apenas tocás un punto, seguís vos.",
      "Con la banda parada, tocá un acorde de arriba para ver su mapa.",
      "Para cambiar de canción, tocá su nombre arriba a la izquierda. Para escribir tus acordes o cambiar el tono o el género, <b>Editar canción</b>, al lado del nombre.",
      "Si tocás durante la cuenta de entrada también se anota: queda en un compás antes del primero.",
      "Las guardadas están en <b>Tomas</b>, y lo que no guardaste queda un rato ahí, en <b>Sin guardar</b>. Con <b>Metrónomo</b> suena solo el clic, sin la banda.",
      "Abrí una toma para verla en tablatura y escucharla a tempo o lenta. <b>Corrida</b> la muestra seguida, sin compases.",
      "Para editarla, tocá una nota: le cambiás cuerda, traste, técnica y duración. Tocá un lugar vacío y lo que toques en el mástil se agrega ahí. Ctrl+Z deshace.",
      `Las tomas quedan en este navegador, hasta ${MAX_TOMAS}. Si borrás los datos del navegador, se pierden.`,
    ],
  },
  preg: {
    titulo: "Contestar frases",
    intro:
      "La página toca una frase de dos compases y te deja dos para contestar. Cada frase se trabaja en tres vueltas.",
    pasos: [
      "Primera vuelta: la imitás.",
      "Segunda: mismo comienzo, otro final.",
      "Tercera: contestás con una idea tuya.",
      "<b>Ver respuesta</b> toca una posible, por si te quedás en blanco.",
      "Con la banda parada, <b>Escuchar al 60 %</b> sirve para sacarla de a poco.",
      "En la tablatura: h es hammer-on, p es pull-off, una raya inclinada es slide, la flecha es bend y la onda, vibrato. Dos o tres números uno arriba del otro se tocan juntos (desde el nivel 5).",
    ],
  },
  solo: {
    titulo: "Armar un solo entero",
    intro:
      "Cinco momentos que suben hasta el clímax y vuelven. La banda acompaña sola.",
    pasos: [
      "<b>Ejemplo:</b> la página toca todo. Escuchá cómo vuelve la idea del arranque.",
      "<b>Nos turnamos:</b> dos compases ella, dos vos.",
      "<b>Toco yo:</b> solo la banda y el mapa.",
      "La zona clara muestra las notas de ese momento. Las demás las podés usar igual.",
      "Con la banda parada, tocá un momento de la curva y después <b>Practicar esta parte en bucle</b>: suena esa parte una y otra vez. Con <b>Salir del bucle</b> vuelve el solo entero.",
    ],
  },
  riff: {
    titulo: "Fabricar un riff",
    intro:
      "Un riff es una idea corta que se repite. Acá son cuatro piezas, y cada una se cambia sin tocar las demás.",
    pasos: [
      "Las piezas: <b>Ritmo</b>, cuántos golpes y dónde caen; <b>Dibujo</b>, cómo se mueven las notas; <b>Remate</b>, qué pasa en los últimos dos tiempos; y <b>Toque</b>, donde PM quiere decir palm mute, la mano derecha apoyada sobre el puente.",
      "<b>Lo toco yo</b> lo saca de la banda para que lo toques vos. <b>Zapar encima</b> lo deja sonando y te lleva al mapa.",
      "En el mástil, las notas del riff van numeradas en orden; las tenues son el resto del tono.",
      "Con la banda parada, tocá una nota del riff (en la tablatura o en el mástil) para moverla o silenciarla. Con una elegida, tocá otra del mástil y <b>Reemplazar por esta</b>.",
      "<b>Sigue los acordes</b> corre el riff con cada acorde. Sin eso, queda quieto en el tono.",
    ],
  },
  base: {
    titulo: "Tu canción",
    intro:
      "Todo sale de acá: el mapa, las frases, el solo y los riffs usan este tono y estos acordes.",
    pasos: [
      "Se entra con <b>Editar canción</b>, al lado del nombre, y se vuelve al modo en el que estabas con el botón de al lado (o eligiendo un modo).",
      "Escribí o pegá los acordes, uno por compás: <b>Am F C G</b>. También sirve <b>Lam Fa Do Sol</b>. Para repetir, <b>Am x2</b> o <b>%</b>.",
      "¿No sabés qué es algo? Tocá el <b>signo de pregunta</b> que tiene al lado: te cuenta para qué sirve y qué probar.",
      "Si en un compás hay dos acordes, escribilos como dos compases y duplicá el tempo.",
      "Entran hasta 32 compases. Si la estrofa y el estribillo son distintos, guardalos como dos canciones.",
      "El tono se deduce de los acordes. Si elegís otro, los acordes se mudan con él, así la guitarra y la banda siempre combinan.",
      "<b>Más grave</b> y <b>Más agudo</b> corren todo medio tono, para que quede cómodo o coincida con la grabación.",
      "El género cambia la batería, el bajo, la guitarra y el tempo.",
    ],
  },
};

/**
 * Los atajos de teclado (src/components/app/teclas.ts). Una letra hace lo
 * mismo que su botón, cuando ese botón está en el modo actual.
 */
export const ATAJOS: [string, string][] = [
  [
    "Barra espaciadora",
    "empieza y para la banda, también después de tocar el mástil o un botón con el mouse. Si llegaste a un botón con Tab, lo aprieta.",
  ],
  ["N", "otra consigna, frase, riff o solo."],
  ["R", "repite la frase o la parte del solo."],
  ["E", "que improvise la página, o el ejemplo, según el modo."],
  ["− y +", "más lento y más rápido (dejándolas apretadas, sigue)."],
  ["M", "prende y apaga el metrónomo, en Libre."],
  ["G", "guarda la toma, en Libre."],
  ["T", "muestra u oculta la tablatura."],
  [
    "C",
    "modo concentración: solo el mástil, los acordes, la consigna, la tablatura y Empezar. Se sale con C, con Esc o con su botón.",
  ],
  ["?", "abre esta ayuda."],
  [
    "Tab y flechas",
    "el mástil es una sola parada: las flechas van de nota en nota (arriba y abajo cambian de cuerda) y Enter la toca. Lo mismo con las partes del solo y las notas del riff; una nota del riff elegida se mueve con arriba y abajo.",
  ],
];

export type Tecnica = "h" | "p" | "s" | "b" | "v";

export interface AyudaTecnica {
  k: Tecnica;
  nombre: string;
  texto: string;
  /** Los trastes que muestra el dibujo, antes y después ("" si no hay). */
  antes: string;
  despues: string;
  /** El trazo SVG del ligado, slide, bend o vibrato. */
  trazo: string;
}

export const AYUDA_TECNICAS: AyudaTecnica[] = [
  {
    k: "h",
    nombre: "Hammer-on",
    texto:
      "Ligado ascendente. Tocás el 5 con púa y martillás el 7 con otro dedo, sin volver a tocar la cuerda. En algunas tablaturas aparece como 5-(7).",
    antes: "5",
    despues: "7",
    trazo: "M44 20Q75 2 106 20",
  },
  {
    k: "p",
    nombre: "Pull-off",
    texto:
      "Ligado descendente. Con los dos dedos puestos, tocás el 7 y lo soltás tirando apenas la cuerda hacia abajo: suena el 5 solo.",
    antes: "7",
    despues: "5",
    trazo: "M44 20Q75 2 106 20",
  },
  {
    k: "s",
    nombre: "Slide",
    texto:
      "Tocás el 5 y arrastrás el mismo dedo hasta el 7 sin aflojar la presión. Se oye el recorrido.",
    antes: "5",
    despues: "7",
    trazo: "M56 38L94 22",
  },
  {
    k: "b",
    nombre: "Bend",
    texto:
      "Tocás el 7 y empujás la cuerda hacia arriba hasta que suene como el 9. Usá tres dedos juntos para tener fuerza y afiná de oído. Desde el nivel 7, a veces suena con otra cuerda quieta; en el unísono, las dos terminan en la misma nota.",
    antes: "7",
    despues: "",
    trazo: "M52 30C74 30 78 24 78 8M72 13l6 -7l6 7",
  },
  {
    k: "v",
    nombre: "Vibrato",
    texto:
      "Con la nota sonando, hacé bends chiquitos y parejos, siempre volviendo al punto de partida. Lento, en balada.",
    antes: "7",
    despues: "",
    trazo:
      "M52 30q3.5 -6 7 0q3.5 6 7 0q3.5 -6 7 0q3.5 6 7 0q3.5 -6 7 0q3.5 6 7 0q3.5 -6 7 0q3.5 6 7 0q3.5 -6 7 0q3.5 6 7 0",
  },
];

/** Las señales del mapa, además de los tres tipos de nota. */
export const SENALES: [string, string][] = [
  ["Flecha coral", "a dónde resuelve una nota de tensión."],
  ["Círculo punteado", "nota que va a descansar en el acorde que viene."],
  ["Zona clara", "dónde estás. Se mueve con la última nota."],
  [
    "Luces en la costa",
    "frases tuyas de tres notas o más, tocadas en la pantalla o, con el micrófono, en tu guitarra.",
  ],
];

export const TIPOS_DE_NOTA = [
  {
    k: "r",
    nombre: "Reposo",
    texto:
      "La cuerda baja. Son notas del acorde: si terminás acá, suena resuelto.",
    punto: { background: "var(--moon)" },
  },
  {
    k: "c",
    nombre: "Color",
    texto:
      "La cuerda queda pareja. No están en el acorde, pero flotan bien encima.",
    punto: { background: "#2f5557", border: "2.5px solid #7fa9a9" },
  },
  {
    k: "t",
    nombre: "Tensión",
    texto:
      "La cuerda sube. Primero tocás esta y después resolvés: seguí la flecha, un traste más abajo.",
    punto: { border: "3px solid var(--coral)" },
  },
] as const;
