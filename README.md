# Zapada guiada

Para aprender a improvisar en guitarra sobre tus propias canciones: el mástil como un mar de reposo, color y tensión, frases de pregunta y respuesta, solos guiados, fábrica de riffs, afinador y una banda que acompaña.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** (Radix) con los tokens de la marca
- **Vitest** para tests, **ESLint** + **Prettier** para calidad
- **GitHub Actions** (CI) y **Vercel** (deploy)
- Más adelante: **Postgres** en Railway y **Clerk** para cuentas (las variables ya están declaradas en `src/lib/env.ts`)

## Desarrollo

Requiere Node 20.9 o superior (la CI usa Node 22, ver `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script                | Qué hace                                     |
| --------------------- | -------------------------------------------- |
| `npm run dev`         | Servidor de desarrollo                       |
| `npm run build`       | Build de producción                          |
| `npm run lint`        | ESLint                                       |
| `npm run format`      | Formatea con Prettier                        |
| `npm run check-types` | Genera los tipos de rutas y corre TypeScript |
| `npm test`            | Tests con Vitest                             |

Variables de entorno: copiá `.env.example` a `.env.local`. Hoy ninguna es obligatoria.

## Estructura

```
src/
  app/
    layout.tsx        layout raíz, neutro (sin CSS global)
    (app)/            todas las rutas: Tailwind, tokens y fuentes
      page.tsx        "/": la app
      zapada.css      estilos de la app (pasan a Tailwind en el rediseño)
      sistema/        referencia viva del sistema de diseño
    globals.css       tokens de marca + shadcn
  audio/             motor de audio (Tone.js), reloj y muestras
  components/         componentes de React (ui/: los de shadcn)
  core/               teoría, guitarra, datos y generación (TypeScript puro)
  estado/             tiendas de Zustand que la sesión publica y React lee
  motor/              la sesión: reloj, banda, rondas, oído y sonido
  lib/                utilidades y env validado
public/audio/         muestras de guitarra y bajo (ver CREDITOS.md)
```

## Migración por etapas

1. **Base** ✅ Next.js, TypeScript, Tailwind, shadcn, CI y deploy en Vercel. La app original corre sin cambios en `/`.
2. **Núcleo** ✅ teoría, guitarra y generación a `src/core/` en TypeScript puro, con tests.
3. **Audio** ✅ motor con Tone.js, muestras de guitarra y bajo, y el micrófono analizado en un AudioWorklet.
4. **Interfaz**: los modos rearmados con componentes, estado en Zustand, mejoras visuales.
5. **Guardado**: capa de repositorio con esquemas Zod, PWA y modo offline.
6. **Cuentas**: Clerk + Postgres (Railway) y migración de lo guardado localmente.

## Deploy

Vercel detecta Next.js solo: importar el repo en Vercel y listo. Cada PR genera un preview y `main` va a producción.
