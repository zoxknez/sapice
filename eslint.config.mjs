import {defineConfig, globalIgnores} from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}", "tests/**/*.ts"],
    ignores: ["src/lib/zod.ts"],
    rules: {
      "no-restricted-imports": ["error", {paths: [{name: "zod", message: "Import {z} from \"@/lib/zod\" so schemas run jitless under the site CSP."}]}]
    }
  },
  globalIgnores([".next/**", "coverage/**", "playwright-report/**", "test-results/**"])
]);
