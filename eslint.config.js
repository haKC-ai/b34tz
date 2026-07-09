import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";

export default [
  { ignores: ["**/dist/**", "**/node_modules/**", "ko-companion.jsx"] },
  js.configs.recommended,
  {
    files: ["apps/web/src/**/*.{js,jsx}"],
    plugins: { react },
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
    rules: { "react/jsx-uses-vars": "error" },
  },
  {
    files: ["apps/server/**/*.js", "apps/web/vite.config.js", "eslint.config.js"],
    languageOptions: { globals: globals.node },
  },
];
