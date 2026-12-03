module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2022: true,
  },
  parserOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
  },
  plugins: ["@typescript-eslint", "unicorn", "unused-imports"],
  ignorePatterns: [
    "node_modules/",
    "dist/",
    "release/",
    "build/",
    "playwright-report/",
    "test-results/",
  ],
  extends: ["plugin:prettier/recommended"],
  rules: {
    "no-unused-vars": "off",
    "@typescript-eslint/no-unused-vars": "off",
    "unused-imports/no-unused-imports": "error",
    "unused-imports/no-unused-vars": [
      "error",
      {
        vars: "all",
        varsIgnorePattern: "^_",
        args: "after-used",
        argsIgnorePattern: "^_",
      },
    ],
    "no-lonely-if": "error",
    "unicorn/prefer-global-this": "error",
    "unicorn/prefer-array-find": "error",
    "unicorn/prefer-includes": "error",
    "unicorn/prefer-string-starts-ends-with": "error",
    "unicorn/prefer-string-slice": "error",
    "unicorn/prefer-modern-dom-apis": "error",
    "unicorn/no-negated-condition": "error",
    "unicorn/prefer-array-index-of": "error",
    "unicorn/prefer-top-level-await": "error",
    "unicorn/prefer-node-protocol": "error",
    "unicorn/prefer-export-from": "error",
    "unicorn/no-zero-fractions": "error",
    "unicorn/prefer-number-properties": "error",
    "unicorn/prefer-string-raw": "error",
    "unicorn/prefer-at": "error",
    "unicorn/prefer-modern-math-apis": "error",
    // "unicorn/prefer-single-call": "error",
  },
  overrides: [
    {
      // Rules that need type information only work on files the TypeScript
      // program (tsconfig.eslint.json) knows about.
      files: ["**/*.ts", "electron/**/*.js", "public/sw.js"],
      parser: "@typescript-eslint/parser",
      parserOptions: {
        project: ["./tsconfig.eslint.json"],
        tsconfigRootDir: __dirname,
        createDefaultProgram: true,
      },
      extends: ["plugin:prettier/recommended"],
      rules: {
        "no-unused-vars": "off",
        "@typescript-eslint/no-unused-vars": "off",
        "@typescript-eslint/no-floating-promises": "error",
        "@typescript-eslint/prefer-optional-chain": "error",
        "@typescript-eslint/prefer-promise-reject-errors": "error",
      },
    },
    {
      files: ["**/*.svelte"],
      parser: "svelte-eslint-parser",
      parserOptions: {
        parser: "@typescript-eslint/parser",
        extraFileExtensions: [".svelte"],
      },
      extends: ["plugin:svelte/recommended", "plugin:prettier/recommended"],
    },
  ],
};
