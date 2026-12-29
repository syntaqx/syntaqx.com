import { createRequire } from "node:module";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import betterTailwind from "eslint-plugin-better-tailwindcss";

const require = createRequire(import.meta.url);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // eslint-plugin-react's version "detect" calls context.getFilename(),
  // which ESLint 10 removed. An explicit version skips detection.
  {
    settings: {
      react: { version: require("react/package.json").version },
    },
  },
  // Tailwind's canonical form (max-h-240, not max-h-[60rem]); the same check
  // the editor shows as suggestCanonicalClasses, failing here instead.
  {
    plugins: { "better-tailwindcss": betterTailwind },
    settings: {
      "better-tailwindcss": { entryPoint: "app/globals.css" },
    },
    rules: {
      "better-tailwindcss/enforce-canonical-classes": ["error", { rootFontSize: 16 }],
    },
  },
  // Next registers jsx-a11y but turns on only six of its rules, as warnings.
  // The full recommended set, as errors (ACCESSIBILITY.md).
  {
    rules: {
      ...require("eslint-plugin-jsx-a11y").flatConfigs.recommended.rules,
      // A labeled region that scrolls sideways is a tab stop so a keyboard
      // can scroll it (WCAG 2.1.1; axe's scrollable-region-focusable).
      "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["tabpanel", "region"] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Gitignored build output (the search index bundle).
    ".generated/**",
    // Vendored static assets — not our code.
    "public/**",
    // Agent worktrees: separate checkouts with their own lint runs.
    ".claude/**",
    // shadcn's sources, snapshotted to check forks against (registry:upstream).
    "registry-upstream/**",
    // Gitignored build output (resume:pdf).
    ".private/**",
  ]),
]);

export default eslintConfig;
