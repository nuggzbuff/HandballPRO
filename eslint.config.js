// eslint.config.js
// ESLint: priporočena pravila za Expo + izklop pravil, ki se tepejo s Prettierjem.
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier/flat");

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ["dist/*", ".expo/*", "android/*", "ios/*", "coverage/*", "expo-env.d.ts"],
  },
  {
    rules: {
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    // Testi in nastavitve Jesta
    files: ["__tests__/**/*", "jest.setup.tsx"],
    languageOptions: { globals: { jest: "readonly" } },
  },
]);
