import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
      // Issue #1347 — circular imports break tree-shaking; see docs/IMPORT_STANDARDS.md.
      "import/no-cycle": ["error", { ignoreExternal: true }],
      // Issue #1602 — lucide-react barrel imports pull the full icon library
      // into the bundle. Use deep imports (lucide-react/dist/esm/icons/<icon>).
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["lucide-react"],
              message: "Import icons directly from lucide-react/dist/esm/icons/<icon> instead of the lucide-react barrel.",
            },
          ],
        },
      ],
    },
  },
  {
    // Issue #1363 — dangerouslySetInnerHTML is an XSS vector. Every usage must
    // pass its markup through sanitize() from '@/app/lib/sanitize' (or
    // '@/lib/sanitize' outside app/): `{{ __html: sanitize(markup) }}`.
    // (app/api/** overrides no-restricted-syntax below, but holds no JSX.)
    files: ["**/*.{jsx,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "warn",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML'] > JSXExpressionContainer > :not(ObjectExpression)",
          message: "Pass an inline object to dangerouslySetInnerHTML: {{ __html: sanitize(markup) }} (see app/lib/sanitize.ts).",
        },
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML'] > JSXExpressionContainer > ObjectExpression > Property[key.name='__html'][value.type!='CallExpression']",
          message: "Un-sanitized dangerouslySetInnerHTML: wrap the markup in sanitize() from '@/app/lib/sanitize'.",
        },
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML'] > JSXExpressionContainer > ObjectExpression > Property[key.name='__html'][value.type='CallExpression'][value.callee.name!='sanitize']",
          message: "Un-sanitized dangerouslySetInnerHTML: wrap the markup in sanitize() from '@/app/lib/sanitize'.",
        },
      ],
    },
  },
  {
    // Issue #1347 — layering: lib/ is the bottom layer and must not reach up
    // into UI (components/) or routes (app/).
    files: ["lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/components/*", "@/app/*"], message: "lib/ must not import from components/ or app/ (see docs/IMPORT_STANDARDS.md)." },
            { group: ["lucide-react"], message: "Import icons directly from lucide-react/dist/esm/icons/<icon> instead of the lucide-react barrel." },
          ],
        },
      ],
    },
  },
  {
    // components/ must not depend on route modules in app/.
    files: ["components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/app/*"], message: "components/ must not import from app/ (see docs/IMPORT_STANDARDS.md)." },
            { group: ["lucide-react"], message: "Import icons directly from lucide-react/dist/esm/icons/<icon> instead of the lucide-react barrel." },
          ],
        },
      ],
    },
  },
  {
    // Issue #1390 — API routes must build JSON responses with the shared
    // helpers in lib/server/apiResponse.ts so every error uses the standard
    // `{ error, message, code? }` envelope.
    files: ["app/api/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.name='NextResponse'][callee.property.name='json']",
          message: "Use apiJson()/apiError() from '@/lib/server/apiResponse' instead of NextResponse.json().",
        },
        {
          selector: "CallExpression[callee.object.name='Response'][callee.property.name='json']",
          message: "Use apiJson()/apiError() from '@/lib/server/apiResponse' instead of Response.json().",
        },
      ],
    },
  },
  {
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];

export default eslintConfig;
