import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  {
    // The WebGL scene is imperative by nature: three.js objects are created once and
    // then mutated every frame inside useFrame. That is exactly what this React
    // Compiler rule forbids for ordinary component state, so it is off here only.
    files: ["src/components/scene/**"],
    rules: { "react-hooks/immutability": "off" },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Third-party source kept as authored (see the header of each file).
    "src/vendor/**", ".open-next/**", ".wrangler/**",
  ]),
]);

export default eslintConfig;
