// Issue #1363 — every `dangerouslySetInnerHTML` must be paired with
// `sanitize()`. ESLint (eslint.config.mjs) warns on any un-sanitized usage.
//
// Sanitization rules:
// - All markup is escaped, then only a small allowlist of formatting tags is
//   restored, and only in their bare form (no attributes). That rules out
//   `<script>`, `<iframe>`, `<img onerror=…>`, `href="javascript:…"`,
//   `style` and every other attribute-based vector.
// - Valid character entities (`&amp;`, `&#39;`, `&#x27;`) are kept as-is;
//   stray `&` characters are escaped.
// - Prefer plain JSX text where possible: React escapes it automatically and
//   needs no `dangerouslySetInnerHTML` at all.

const ALLOWED_TAGS = [
  "b", "strong", "i", "em", "u", "s", "br", "p",
  "ul", "ol", "li", "code", "pre", "blockquote",
] as const;

const ENTITY = /&(?!(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi;
const ALLOWED_TAG = new RegExp(
  `&lt;(\\/?)(${ALLOWED_TAGS.join("|")})\\s*\\/?&gt;`,
  "gi",
);

function escapeHtml(input: string): string {
  return input
    .replace(ENTITY, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Returns an HTML string that is safe to pass to `dangerouslySetInnerHTML`.
 *
 * @example
 * <div dangerouslySetInnerHTML={{ __html: sanitize(markup) }} />
 */
export function sanitize(html: string | null | undefined): string {
  if (html == null) return "";
  return escapeHtml(String(html)).replace(
    ALLOWED_TAG,
    (_match, slash: string, tag: string) => `<${slash}${tag.toLowerCase()}>`,
  );
}

export default sanitize;
