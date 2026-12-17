/*
 * Audio de Zapada guiada (solo en el navegador).
 * - motor:   mezcla con Tone.js e instrumentos con muestras grabadas
 * - reloj:   tempo de la banda con el Transport de Tone.js
 * - oido-worklet: análisis del micrófono en un AudioWorklet
 * - muestras, tiempo, cuerda, oido: funciones puras, con tests
 */
export * from "./cuerda";
export * from "./motor";
export * from "./muestras";
export * from "./oido";
export * from "./oido-worklet";
export * from "./reloj";
export * from "./tiempo";
export * from "./humano";
