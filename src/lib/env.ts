import { createEnv } from "@t3-oss/env-nextjs";
import * as z from "zod";

/*
 * Variables de entorno validadas (mismo esquema que menuxify).
 * Hoy la app no necesita ninguna; quedan declaradas como opcionales para
 * enganchar Postgres (Railway) y Clerk sin tocar el resto del código.
 * Cuando se activen, pasan a ser obligatorias quitando `.optional()`.
 */
export const env = createEnv({
  server: {
    DATABASE_URL: z.url().optional(),
    CLERK_SECRET_KEY: z.string().min(1).optional(),
  },
  client: {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1).optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  },
  emptyStringAsUndefined: true,
});
