import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ResponsiveTable, { type TableColumn } from "./ResponsiveTable";

interface Row {
  id: string;
  name: string;
}

const columns: TableColumn<Row>[] = [
  { key: "name", header: "Name", render: (row) => row.name },
];
const rows: Row[] = [{ id: "1", name: "Alpha" }];

// #1581 — pinning test: every <th> already carries scope="col", and an
// optional `caption` prop (sr-only) is already supported. No axe-core test
// is added: axe-core/jest-axe isn't a project dependency in this repo, and
// installing new tooling is out of scope here — see the PR description.
describe("ResponsiveTable accessibility", () => {
  it("gives every header cell a scope=col attribute", () => {
    const html = renderToStaticMarkup(
      <ResponsiveTable columns={columns} rows={rows} rowKey={(row) => row.id} />
    );

    const headerCellCount = (html.match(/<th\b/g) ?? []).length;
    const scopedCellCount = (html.match(/<th scope="col"/g) ?? []).length;
    expect(headerCellCount).toBeGreaterThan(0);
    expect(scopedCellCount).toBe(headerCellCount);
  });

  it("renders a descriptive caption when one is provided", () => {
    const html = renderToStaticMarkup(
      <ResponsiveTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        caption="Recent clip performance"
      />
    );

    expect(html).toContain("<caption");
    expect(html).toContain("Recent clip performance");
  });

  it("omits the caption element when none is provided", () => {
    const html = renderToStaticMarkup(
      <ResponsiveTable columns={columns} rows={rows} rowKey={(row) => row.id} />
    );

    expect(html).not.toContain("<caption");
  });
});
