import { describe, expect, it } from "vitest";
import { offlineClipQueue } from "./offlineClipQueue";

/**
 * #1571 asks for this queue's IndexedDB-persisted payload to be encrypted
 * and auto-expired. Neither applies: this module is still the TODO(#1461)
 * stub — an empty, in-memory array, never written to IndexedDB or anywhere
 * else. There's nothing to encrypt or expire until #1461 actually builds the
 * queue; see the comment in offlineClipQueue.ts for what its storage layer
 * should do once it exists. Pins the current (unimplemented) shape so this
 * isn't silently assumed to already be the real, persisted queue.
 */
describe("offlineClipQueue (TODO(#1461) stub)", () => {
  it("is an empty, in-memory array — not yet persisted anywhere", () => {
    expect(Array.isArray(offlineClipQueue)).toBe(true);
    expect(offlineClipQueue).toHaveLength(0);
  });
});
