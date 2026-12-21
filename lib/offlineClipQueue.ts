// TODO(#1461): queue upload requests while offline and retry on reconnect
//
// #1571 asks for this queue's IndexedDB-persisted payload to encrypt
// sensitive fields with encryptPII (lib/secureStorage.ts) and auto-expire
// entries after 7 days. Neither applies yet: this module doesn't write to
// IndexedDB (or anywhere) at all — #1461's queuing/retry behavior, which
// this issue assumed already existed, hasn't been built. Once #1461 adds
// real persistence, its storage layer should encrypt any presigned
// URL/token/PII fields with encryptPII before writing, and expire entries
// older than 7 days.
export const offlineClipQueue: unknown[] = []; // show queued items in dashboard
