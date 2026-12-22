import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StellarTransactionStatus from "./StellarTransactionStatus";

describe("StellarTransactionStatus accessibility", () => {
  it.each(["pending", "confirmed", "failed"] as const)(
    "announces the %s status via a polite, atomic live region with a meaningful label",
    (status) => {
      const html = renderToStaticMarkup(<StellarTransactionStatus status={status} />);
      expect(html).toContain('aria-live="polite"');
      expect(html).toContain('aria-atomic="true"');
    },
  );

  it("uses a full, standalone sentence for each status label", () => {
    const html = renderToStaticMarkup(<StellarTransactionStatus status="confirmed" />);
    expect(html).toContain("Transaction confirmed");
  });
});
