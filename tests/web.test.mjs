import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {decodeField, inspect} from "../web/core.mjs";
const profile = JSON.parse(readFileSync(new URL("../profile.json", import.meta.url), "utf8"));

test("decode only standardized values", () => {
  assert.equal(decodeField(new DataView(new Uint8Array([50]).buffer), "percent"), "50%");
  assert.equal(decodeField(new DataView(new Uint8Array([255]).buffer), "percent"), null);
});
test("missing services do not send requests to unrelated characteristics", async () => {
  const result = await inspect({async getPrimaryService() {
    throw Object.assign(new Error("missing"), {name:"NotFoundError"});
  }}, profile, "amiibolink");
  assert.ok(result.services.every(s => s.status === "not found"));
  assert.ok(Object.values(result.information).every(v => v === null));
});
