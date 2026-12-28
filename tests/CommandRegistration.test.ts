import test from "node:test";
import assert from "node:assert/strict";
import {
  registerCommands,
  registry,
} from "../src/core/commands/registerCommands.js";

test("application command registration is safe to repeat", () => {
  registry.clear();

  registerCommands();
  const first = registry.getAll();

  registerCommands();
  const second = registry.getAll();

  assert.ok(first.length > 0, "commands should be registered");
  assert.equal(second.length, first.length, "repeated registration must not add commands");
  assert.deepEqual(second, first, "repeated registration must preserve the registry");
  assert.equal(registry.get("p"), registry.get("ping"));
  assert.equal(registry.get("setprefix"), registry.get("prefix"));
});
