import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

// Issue #1526 — internal modules are imported through the `@/` alias
// (tsconfig.json `paths`), never with parent-relative paths like
// `../../lib/foo`. Same-folder `./sibling` imports stay allowed.
const relativeParentImportPattern = {
  regex: "^\\.\\./",
  message: "Use the `@/` alias for internal modules instead of a parent-relative import (e.g. `@/lib/foo`, not `../lib/foo`).",
};

// Issue #1602 — lucide-react barrel imports pull the full icon library
// into the bundle. Use deep imports (lucide-react/dist/esm/icons/<icon>).
const lucideBarrelPattern = {
  group: ["lucide-react"],
  message: "Import icons directly from lucide-react/dist/esm/icons/<icon> instead of the lucide-react barrel.",
};

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
      // Issue #1347 — circular imports break tree-shaking; see docs/IMPORT_STANDARDS.md.
      "import/no-cycle": ["error", { ignoreExternal: true }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [lucideBarrelPattern, relativeParentImportPattern],
        },
      ],
    },
  },
  {
    // clips-backend/ is a separate NestJS project with its own tsconfig and no
    // `@/` alias, so the frontend's alias rule does not apply there.
    files: ["clips-backend/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [lucideBarrelPattern],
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
            lucideBarrelPattern,
            relativeParentImportPattern,
          ],
        },
      ],
      // Issue #1536 — module-scope functions in lib/ are named `function`
      // declarations (see CONTRIBUTING.md). `func-style` bans function
      // expressions assigned to variables; arrow functions stay allowed for
      // nested callbacks and closures, but not at module scope.
      "func-style": ["error", "declaration", { allowArrowFunctions: true }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression.init",
          message: "Use a named `function` declaration for module-scope functions in lib/ (see CONTRIBUTING.md).",
        },
        {
          selector: "Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression.init",
          message: "Use `export function name()` instead of an exported arrow function in lib/ (see CONTRIBUTING.md).",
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
            lucideBarrelPattern,
            relativeParentImportPattern,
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
      // Issue #1514 — no debug console.log in API routes; console.error/warn
      // stay allowed for real errors.
      "no-console": ["error", { allow: ["error", "warn"] }],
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
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts", "clips-backend/**"],
  },
];

export default eslintConfig;
