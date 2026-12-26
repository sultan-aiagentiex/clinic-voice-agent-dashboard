import { expect, it } from "vitest";
import { forgetSession } from "./session";

const storageWith = (keys: string[]) => {
  const items = new Map(keys.map((key) => [key, "value"]));
  const storage = {
    get length() { return items.size; },
    key: (index: number) => [...items.keys()][index] ?? null,
    removeItem: (key: string) => items.delete(key),
  } as unknown as Storage;
  return { storage, items };
};

it("removes every part of the session and keeps other settings", () => {
  const { storage, items } = storageWith(["sb-abc-auth-token.0", "theme", "sb-abc-auth-token.1", "sb-abc-auth-token", "i18nextLng"]);
  forgetSession(storage);
  expect([...items.keys()]).toEqual(["theme", "i18nextLng"]);
});
