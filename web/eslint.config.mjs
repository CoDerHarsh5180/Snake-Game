import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Radix is only imported inside the components/ui/ wrappers.
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["components/ui/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["radix-ui", "radix-ui/*", "@radix-ui/*"],
              message: "Import our wrappers from components/ui/ instead of Radix directly.",
            },
          ],
        },
      ],
    },
  },
  // Shared with the Node server (imported through its @web/lib alias): plain TypeScript only.
  // Add a folder here when the server starts importing it (zod schemas, socket events).
  {
    files: ["lib/engine/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*", "motion", "motion/*"],
              message: "Shared code runs on the server too: no React, Next or Motion.",
            },
            {
              group: ["radix-ui", "radix-ui/*", "@radix-ui/*", "@/*"],
              message: "Shared code may only import other shared code, with relative paths.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...["window", "document", "localStorage", "sessionStorage", "navigator", "requestAnimationFrame"].map(
          (name) => ({ name, message: "Shared code runs on the server too: no DOM or browser globals." }),
        ),
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
