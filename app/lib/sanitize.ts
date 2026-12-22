// Issue #1363 — canonical import path for HTML sanitization in route code.
// The implementation lives in lib/ so components/ (which must not import from
// app/) can use it too: `import { sanitize } from "@/lib/sanitize"`.
export { sanitize, default } from "@/lib/sanitize";
