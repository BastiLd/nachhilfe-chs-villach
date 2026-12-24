import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-echt/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Kleine Node-Helfer (CommonJS, laden die Quelldateien selbst): gehören nicht zur App
    "scripts/**",
  ]),
]);

export default eslintConfig;
