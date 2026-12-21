import { describe, expect, it } from "vitest";
import { sanitiseFilename } from "./download";

// #1572 — path-traversal and separator characters must never survive into
// a.download or the /api/download proxy's Content-Disposition header.
describe("sanitiseFilename", () => {
  it("strips forward-slash path traversal sequences", () => {
    expect(sanitiseFilename("../../evil.exe")).not.toContain("/");
  });

  it("strips backslash path traversal sequences", () => {
    expect(sanitiseFilename("..\\..\\evil.exe")).not.toContain("\\");
  });

  it("never produces a result containing a path separator for any input", () => {
    const inputs = [
      "../../../etc/passwd",
      "..\\..\\windows\\system32",
      "a/b/c.mp4",
      "a\\b\\c.mp4",
    ];
    for (const input of inputs) {
      const result = sanitiseFilename(input);
      expect(result).not.toMatch(/[/\\]/);
    }
  });

  it("keeps a normal, already-safe filename unchanged", () => {
    expect(sanitiseFilename("my clip (final) v2.mp4")).toBe("my clip (final) v2.mp4");
  });

  it("falls back to clip.mp4 when everything is stripped", () => {
    expect(sanitiseFilename("///\\\\")).toBe("clip.mp4");
  });

  it("falls back to clip.mp4 for an empty string", () => {
    expect(sanitiseFilename("")).toBe("clip.mp4");
  });

  it("trims surrounding whitespace left after stripping", () => {
    expect(sanitiseFilename("  clip  ")).toBe("clip");
  });
});
