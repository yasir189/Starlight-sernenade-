import test from "node:test";
import assert from "node:assert/strict";
import { CommandRegistry } from "../src/core/registry/CommandRegistry.js";
import type { Command } from "../src/types/Command.js";

function makeCommand(
  name: string,
  aliases: string[] = []
): Command {
  return {
    name,
    description: `Test command ${name}`,
    aliases,
    async execute() {},
  };
}

test("registers names and aliases case-insensitively", () => {
  const registry = new CommandRegistry();
  const command = makeCommand("Ping", ["P"]);

  registry.register(command);

  assert.equal(registry.get("PING"), command);
  assert.equal(registry.get("p"), command);
  assert.equal(registry.getAll().length, 1);
});

test("rejects duplicate names without changing the registry", () => {
  const registry = new CommandRegistry();
  const original = makeCommand("ping");

  registry.register(original);

  assert.throws(
    () => registry.register(makeCommand("PING", ["newalias"])),
    /already registered/
  );

  assert.equal(registry.getAll().length, 1);
  assert.equal(registry.has("newalias"), false);
});

test("rejects alias collisions without partial registration", () => {
  const registry = new CommandRegistry();

  registry.register(makeCommand("first", ["shared"]));

  assert.throws(
    () => registry.register(makeCommand("second", ["newalias", "shared"])),
    /already registered/
  );

  assert.equal(registry.has("second"), false);
  assert.equal(registry.has("newalias"), false);
  assert.equal(registry.getAll().length, 1);
});

test("rejects aliases that duplicate their own command name", () => {
  const registry = new CommandRegistry();

  assert.throws(
    () => registry.register(makeCommand("ping", ["PING"])),
    /duplicate key/
  );

  assert.equal(registry.getAll().length, 0);
});

test("clear removes commands and aliases", () => {
  const registry = new CommandRegistry();

  registry.register(makeCommand("ping", ["p"]));
  registry.clear();

  assert.equal(registry.getAll().length, 0);
  assert.equal(registry.has("ping"), false);
  assert.equal(registry.has("p"), false);
});
