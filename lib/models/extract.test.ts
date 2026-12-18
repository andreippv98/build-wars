import { Document } from "@gltf-transform/core";
import { getBounds } from "@gltf-transform/functions";
import { describe, expect, it } from "vitest";
import { addBox, findNodeByName, keepChildren } from "./extract";

function sceneWith(names: string[]) {
  const document = new Document();
  const parent = document.createNode("root");
  for (const name of names) parent.addChild(document.createNode(name));
  document.createScene().addChild(parent);
  return { document, parent };
}

describe("keepChildren", () => {
  it("keeps only the named children and reports names it did not find", () => {
    const { parent } = sceneWith(["body", "glass", "gpu", "logo"]);
    const { missing } = keepChildren(parent, ["body", "glass", "typo"]);
    expect(parent.listChildren().map((n) => n.getName())).toEqual(["body", "glass"]);
    expect(missing).toEqual(["typo"]);
  });
});

describe("findNodeByName", () => {
  it("finds a nested node and fails clearly otherwise", () => {
    const { document } = sceneWith(["body"]);
    expect(findNodeByName(document, "body").getName()).toBe("body");
    expect(() => findNodeByName(document, "nope")).toThrow(/nope/);
  });
});

describe("addBox", () => {
  it("adds a closed 12-triangle box with exactly the given bounds", () => {
    const { document, parent } = sceneWith([]);
    const node = addBox(document, parent, {
      name: "top_panel",
      min: [1, 2, 3],
      max: [4, 2.5, 9],
      color: [0.1, 0.1, 0.1],
    });
    expect(node.getMesh()?.listPrimitives()[0].getIndices()?.getCount()).toBe(36);
    const bounds = getBounds(node);
    expect(bounds.min).toEqual([1, 2, 3]);
    expect(bounds.max).toEqual([4, 2.5, 9]);
  });

  it("rejects a box whose max is below its min", () => {
    const { document, parent } = sceneWith([]);
    expect(() =>
      addBox(document, parent, { name: "bad", min: [0, 0, 0], max: [-1, 1, 1], color: [0, 0, 0] }),
    ).toThrow();
  });
});
