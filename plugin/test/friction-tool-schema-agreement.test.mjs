import { test } from "node:test";
import assert from "node:assert/strict";

import { OPERATIONS, toolDescriptorFor } from "../lib/friction-tools.js";
import {
  CORRECT_REMOVABLE_FIELDS_FOR_TEST as CORRECT_REMOVABLE_FIELDS,
  FRICTION_REMOVABLE_FIELDS,
} from "../lib/friction-writer.js";

function removalsEnum() {
  const descriptor = toolDescriptorFor(
    "friction-write-object",
    OPERATIONS["friction-write-object"],
    async () => ({}),
  );
  return descriptor.parameters.properties.frontmatter_removals.items.enum;
}

test("the enum is computed from the writer's allow-lists, not restated", () => {
  const enumValues = new Set(removalsEnum());
  const fromWriter = new Set([...FRICTION_REMOVABLE_FIELDS, ...CORRECT_REMOVABLE_FIELDS]);

  for (const field of fromWriter) {
    assert.ok(
      enumValues.has(field),
      `"${field}" is accepted by the writer but absent from the tool schema — the model would never try it`,
    );
  }
  for (const field of enumValues) {
    assert.ok(
      fromWriter.has(field),
      `"${field}" is in the tool schema but no writer path accepts it — the model would be told to try a write that fails closed`,
    );
  }
  assert.deepEqual([...enumValues].sort(), [...fromWriter].sort(), "the two surfaces must answer identically");
});

test("the description names the real allow-lists instead of a frozen prose copy", () => {
  const description = toolDescriptorFor(
    "friction-write-object",
    OPERATIONS["friction-write-object"],
    async () => ({}),
  ).parameters.properties.frontmatter_removals.description;

  for (const field of new Set([...FRICTION_REMOVABLE_FIELDS, ...CORRECT_REMOVABLE_FIELDS])) {
    assert.ok(description.includes(field), `description must mention ${field} (it is an accepted name)`);
  }
});

test("记录观察的工具走 defineTool 归一化，与其余 LDVH 工具同形态（裸 descriptor 会留下扁平映射）", async () => {
  const { registerFrictionChildSurface } = await import("../lib/friction-tools.js");
  let captured = null;
  registerFrictionChildSurface({ tools: { register: (d) => { captured = d; return () => {}; } } }, {
    isFrictionDiscoveryEnabled: () => true,
    resolveProjectId: async () => "p",
    resolveSessionId: () => "s",
    dshHomePath: (...segs) => segs.join("/"),
  });

  assert.equal(
    captured.parameters.type,
    "object",
    "parameters 须是完整 JSON Schema 根（type: object）——裸 descriptor 注册会保留扁平参数映射，"
      + "消费方把它当 schema 读时，名为 title/description 等保留关键字的参数会触发 schema 校验失败",
  );
  assert.ok(
    captured.parameters.properties && typeof captured.parameters.properties === "object",
    "parameters 须带 properties 容器，参数定义放在其下而不是平铺在根上",
  );

  const names = Object.keys(captured.parameters.properties);
  assert.ok(names.includes("title"), "短标题参数名保持 title（形态归一化后不再与 schema 关键字冲突）");
  assert.ok(
    !names.some((name) => ["type", "properties", "items", "required"].includes(name)),
    "根级不得残留被误当作 schema 关键字的参数名",
  );
});
