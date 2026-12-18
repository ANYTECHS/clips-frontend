# Scripts

Scripts are grouped by their primary responsibility.

## Build and translation checks

- `npm run validate:translations` runs `build/validate-translations.mjs` and
  checks translation-key parity against `lib/i18n/locales/en.json`.
- `node scripts/build/_verify-i18n.mjs` runs a standalone translation and
  formatting verification using Node built-ins. It writes its report to
  `scripts/build/_verify-result.txt`.

## Security checks

- `node scripts/security/check-external-scripts.mjs` checks application code
  for third-party scripts without SRI attributes.
- `node scripts/security/verify-security-headers.mjs` statically checks
  `next.config.ts`. Set `BASE_URL` to also verify headers from a running app.

## Data migration

- `NEXT_PUBLIC_PII_ENCRYPTION_KEY=<base64-or-hex-32-byte-key> node
  scripts/data-migration/re-encrypt-pii.mjs <input.json> <output.json>`
  converts a plaintext localStorage export to encrypted values. Keep the key
  out of source control and provide input/output files in the documented JSON
  format in the script header.
