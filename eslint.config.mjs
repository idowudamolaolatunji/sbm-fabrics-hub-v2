import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  { ignores: [".next/**", "node_modules/**", "migration/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Matches the original project's lint setup.
      "@typescript-eslint/no-unused-vars": "off",
      // Copy is kept verbatim from the original site (plain apostrophes/quotes render identically).
      "react/no-unescaped-entities": "off",
    },
  },
  {
    // Generated shadcn/ui primitives — kept verbatim from the original project.
    files: ["src/components/ui/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },
];

export default eslintConfig;
