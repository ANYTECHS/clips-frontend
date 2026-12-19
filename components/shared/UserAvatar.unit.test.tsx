import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import UserAvatar from "./UserAvatar";

// #1587
describe("UserAvatar alt text", () => {
  it("uses the explicit name prop when given", () => {
    const html = renderToStaticMarkup(
      <UserAvatar user={{ username: "jdoe" }} name="Jane Doe" />
    );
    expect(html).toContain("Jane Doe&#x27;s avatar");
  });

  it("falls back to the user's username when no name prop is given", () => {
    const html = renderToStaticMarkup(<UserAvatar user={{ username: "jdoe" }} />);
    expect(html).toContain("jdoe&#x27;s avatar");
  });

  it("falls back to Guest when the user has no identifying field", () => {
    const html = renderToStaticMarkup(<UserAvatar user={null} />);
    expect(html).toContain("Guest&#x27;s avatar");
  });
});
