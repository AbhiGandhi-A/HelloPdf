import js from "@eslint/js";
const globals = Object.fromEntries(
  "Buffer URL URLSearchParams process fetch console Response Request crypto TextEncoder TextDecoder btoa AbortSignal self caches document localStorage window confirm location navigator"
    .split(" ")
    .map((name) => [name, "readonly"]),
);
export default [
  {
    ...js.configs.recommended,
    files: [
      "server/**/*.js",
      "functions/**/*.js",
      "scripts/*.mjs",
      "public/*.js",
      "tests/*.mjs",
    ],
    languageOptions: { globals },
    rules: {
      ...js.configs.recommended.rules,
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
];
