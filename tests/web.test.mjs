import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {decodeField, inspect, summarizeProperties} from "../web/core.mjs";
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

test("NUS properties summarized without reading its payloads", async () => {
  const chars = [{properties:{write:true,writeWithoutResponse:true}}, {properties:{notify:true}}];
  const service = {async getCharacteristics(){return chars}, async getCharacteristic(){throw Error("unexpected")}};
  const server = {async getPrimaryService(uuid){
    if (uuid === profile.services[0].uuid) return service;
    throw Object.assign(new Error("missing"), {name:"NotFoundError"});
  }};
  const result = await inspect(server, profile, "amiibolink");
  assert.deepEqual(result.services[0].capabilities, {read:0,write:1,"write-without-response":1,notify:1,indicate:0});
  assert.equal(result.services[0].characteristics, 2);
  assert.ok(Object.values(result.information).every(v=>v===null));
  assert.equal(summarizeProperties([]).write, 0);
});
