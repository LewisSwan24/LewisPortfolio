import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      ".worktrees/**",
      "docs/**",
      "output/**",
      "playwright-report/**",
      "coverage/**",
      "lighthouse-report/**",
      "test-results/**",
      "next-env.d.ts",
      // Packed lessons from other projects, not source.
      "public/demos/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
];

export default eslintConfig;
