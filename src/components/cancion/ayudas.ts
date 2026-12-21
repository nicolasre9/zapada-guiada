/*
 * Las ayudas de Canción, para quien no sabe de música: qué es cada cosa y qué
 * conviene probar. Se abren con el signo de pregunta al lado de cada título.
 * Las notas y los acordes van entre llaves, en Do Re Mi: se muestran en el
 * sistema elegido (ver conNotas).
 */
import type { CalidadId, GeneroId, ModoId } from "@/core";

export interface Ayuda {
  titulo: string;
  /** Qué es y qué cambia. */
  que: string;
  /** Qué probar. */
  probar: readonly string[];
}

export const AYUDAS = {
  acordes: {
    titulo: "Acordes",
    que: "Un acorde son varias notas que suenan juntas. La lista dice cuál toca la banda en cada compás (cuatro tiempos) y, al terminar, vuelve a empezar. La guitarra elige sus notas según el acorde que suena.",
    probar: [
      "Con cuatro acordes ya hay canción: {Lam} {Fa} {Do} {Sol} funciona siempre.",
      "Una m chica quiere decir menor: más triste. Sin nada, mayor: más alegre.",
      "Si empezás y terminás con el mismo acorde, suena resuelto.",
    ],
  },
  tono: {
    titulo: "Tono",
    que: "Es la nota que suena a “casa”: donde todo descansa. Al elegir otra, se mudan juntos los acordes y la guitarra. Es la misma canción, más aguda o más grave.",
    probar: [
      "Si no sabés cuál va, dejalo en Detectar: sale de los acordes.",
      "{La}, {Mi} y {Re} son cómodos en la guitarra.",
      "Cambialo para cantar más cómodo o para igualar una grabación.",
    ],
  },
  escala: {
    titulo: "Escala",
    que: "Son las notas que usa la guitarra para improvisar sobre esos acordes. Cambia el ánimo del solo, no los acordes: por eso, si no combinan, suena desafinado.",
    probar: [
      "Menor para algo triste o intenso; mayor para algo luminoso.",
      "Blues si los acordes son todos de séptima, como {La7} {Re7} {Mi7}.",
      "Si algo suena raro, poné el tono en Detectar: elige la escala sola.",
    ],
  },
  genero: {
    titulo: "Género",
    que: "Es el estilo de la banda: cambia la batería, el bajo, cómo rasguea la guitarra y la velocidad. Los acordes y el tono quedan igual.",
    probar: [
      "Para practicar tranquilo: Balada o Ambiental.",
      "Probá los mismos acordes en dos géneros: parecen dos canciones.",
    ],
  },
  tempo: {
    titulo: "Tempo",
    que: "La velocidad, en golpes por minuto. A 60 hay un golpe por segundo; a 120, dos.",
    probar: [
      "Para aprender, entre 60 y 80. Subilo de a 5 cuando te salga cómodo.",
      "Si no llegás a una frase, bajá el tempo antes que el nivel.",
    ],
  },
  transponer: {
    titulo: "Más grave, más agudo",
    que: "Corre la canción entera medio tono, que es un traste de la guitarra. La canción no cambia: solo la altura.",
    probar: [
      "Usalo si la grabación con la que tocás está un poco más arriba o más abajo.",
      "Doce veces para el mismo lado es volver a los mismos acordes.",
    ],
  },
  compases: {
    titulo: "Compás por compás",
    que: "Acá cambiás un acorde por vez. Arriba están los que mejor siguen al compás anterior; los otros del tono también combinan, con un cambio más marcado. El dibujo muestra cómo se pone la mano: los números son los dedos.",
    probar: [
      "Cambiá uno solo y escuchá la vuelta entera antes de cambiar otro.",
      "Para que el final pida volver a empezar, terminá en un acorde distinto del primero.",
      "“Más atmósfera” es el mismo acorde con una nota de más: suena más abierto.",
    ],
  },
  fundamental: {
    titulo: "Fundamental",
    que: "La nota que le da el nombre al acorde y la que toca el bajo. En {Lam} es {La}; en {Do}, {Do}.",
    probar: [
      "Los acordes de los botones de arriba ya combinan con tu canción. Usá esto cuando busques uno de afuera.",
      "Un acorde de afuera sorprende: con uno por vuelta alcanza.",
    ],
  },
  tipo: {
    titulo: "Tipo",
    que: "Qué notas acompañan a la fundamental: es el carácter del acorde. La misma fundamental puede sonar alegre, triste o tensa.",
    probar: [
      "Cambiá un menor por m7, o un mayor por maj7: es el mismo acorde, más suave.",
      "Un 7 en el último compás empuja a volver al principio.",
      "dim, aug y m7b5 son muy tensos: usalos de paso.",
    ],
  },
  patrones: {
    titulo: "Patrones",
    que: "Cómo toca la guitarra de la banda en cada compás: rasgueando, nota por nota (arpegio) o en golpes cortos.",
    probar: [
      "Cada género ya trae el suyo. Cambialo si querés otro clima.",
      "Con menos golpes queda más lugar para tu solo.",
    ],
  },
  pintar: {
    titulo: "Golpe para pintar",
    que: "Para armar tu propio patrón. Elegís un golpe y tocás los casilleros: cada uno es un cuarto de tiempo y los números marcan los cuatro tiempos.",
    probar: [
      "Empezá con un rasgueo en el 1 y en el 3, y después agregá.",
      "“Apagado” es un golpe seco, sin nota: da ritmo sin llenar.",
    ],
  },
} as const satisfies Record<string, Ayuda>;

export type AyudaId = keyof typeof AYUDAS;

/** Cómo suena cada escala. */
export const SOBRE_LA_ESCALA: Record<ModoId, string> = {
  menor: "Melancólica e intensa. La más usada en rock y baladas.",
  mayor: "Luminosa y tranquila. La de casi todas las canciones alegres.",
  dorico: "Menor, pero con un brillo: ideal para solos que flotan.",
  mixo: "Mayor con actitud: la del rock clásico y el funk.",
  frigio: "Oscura, con aire flamenco. Va bien en metal.",
  armonica: "Menor y dramática, con sabor a tango o a música clásica.",
  blues: "La del blues: mezcla notas tristes sobre acordes fuertes.",
};

/** Cómo suena cada género. */
export const SOBRE_EL_GENERO: Record<GeneroId, string> = {
  balada: "Lenta y con notas sueltas: la mejor para empezar.",
  ambiental: "Casi quieta, con mucho eco. Para notas largas.",
  blues: "Con balanceo: los golpes van de a pares, uno largo y uno corto.",
  rock: "Firme y directo, con la guitarra apenas saturada.",
  metal: "Rápido y pesado, con golpes apagados y cortos.",
  funk: "Entrecortado y bailable: importan más los silencios que las notas.",
  pop: "Parejo y liviano, con el bajo bien marcado.",
  reggae: "La guitarra toca a contratiempo, entre golpe y golpe.",
  power: "Lenta pero grande: arranca suave y crece.",
  grunge: "Crudo y pesado, con rasgueos bien abiertos.",
  grungeLento: "Pesado y arrastrado, con acordes que quedan sonando.",
  grungeLimpio: "El mismo aire, sin distorsión: para la parte tranquila.",
};

/** Cómo suena cada tipo de acorde. */
export const SOBRE_EL_TIPO: Record<CalidadId, string> = {
  M: "Alegre y estable.",
  m: "Triste o intenso, y estable.",
  "7": "Tenso: pide ir a otro acorde. Es el del blues.",
  m7: "Menor, más suave. Queda bien casi siempre en lugar de un menor.",
  j: "Mayor soñador: suave y abierto.",
  s2: "Ni alegre ni triste: abierto, en suspenso.",
  s4: "En suspenso: pide volver al acorde mayor o menor.",
  a9: "Mayor con más aire.",
  ma9: "Menor con más aire: muy de balada.",
  "5": "Solo dos notas, el de rock y metal. No es ni mayor ni menor.",
  "9": "Como el 7, con más color: muy de funk.",
  m9: "Menor suave y profundo.",
  j9: "Mayor soñador, con más brillo todavía.",
  jl: "Mayor soñador y un poco mágico: de ciencia ficción.",
  "6": "Mayor dulce, con aire antiguo.",
  m6: "Menor misterioso, de película.",
  d: "Muy tenso: usalo de paso hacia otro acorde.",
  h: "Tenso y triste: de paso, antes de un 7.",
  au: "Raro e inestable: crea suspenso.",
};
