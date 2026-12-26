import { expect, it } from "vitest";
import { fetchAll } from "./fetchAll";

it("reads past the database's 1000-row limit", async () => {
  const table = Array.from({ length: 2300 }, (_, i) => i);
  const rows = await fetchAll(async (from, to) => ({ data: table.slice(from, to + 1), error: null }));
  expect(rows).toEqual(table);
});

it("reports an error instead of showing part of the data", async () => {
  await expect(fetchAll(async () => ({ data: null, error: new Error("offline") }))).rejects.toThrow("offline");
});
