import js from "@eslint/js";
import globals from "globals";
import { defineConfig, globalIgnores } from "eslint/config";

/** Baseline lint only — admin uses vueCompat patterns incompatible with strict react-hooks rules. */
export default defineConfig([
  globalIgnores(["dist", "node_modules"]),
  {
    files: ["**/*.{js,jsx}"],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // vueCompat / compiled pages surface many unused imports; hooks rules are skipped here too.
      "no-unused-vars": "off",
    },
  },
]);
