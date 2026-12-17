import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-explicit-any": "error",
      // Akses API hanya lewat lib/api.ts dan lib/api-server.ts (AGENTS.md §2.5)
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Gunakan lib/api.ts atau lib/api-server.ts untuk memanggil API." },
      ],
    },
  },
  {
    files: ["lib/api.ts", "lib/api-server.ts", "app/internal/**", "**/*.test.ts"],
    rules: { "no-restricted-globals": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "coverage/**"]),
]);
