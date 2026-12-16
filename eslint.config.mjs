import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Desactiva las reglas de formato: de eso se encarga Prettier.
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Código original montado tal cual en la etapa 1; se migra por módulos.
    "public/legacy/**",
    "src/legacy/app.js",
    "src/legacy/markup.ts",
  ]),
]);

export default eslintConfig;
