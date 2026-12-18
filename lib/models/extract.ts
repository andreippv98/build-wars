import type { Document, Node, vec3 } from "@gltf-transform/core";

/**
 * Cutting one object out of a larger scene file, e.g. the case out of a model of a whole PC.
 * Used by `pnpm models:extract`; then `pnpm models:align` and `pnpm models:import` as usual.
 */

/** The node named `name` anywhere in the document, or an error naming what exists instead. */
export function findNodeByName(document: Document, name: string): Node {
  const node = document
    .getRoot()
    .listNodes()
    .find((n) => n.getName() === name);
  if (!node) throw new Error(`No node named "${name}" in the file.`);
  return node;
}

/**
 * Keeps only the listed children of `parent` (exact names) and detaches every other child.
 * Returns the names that were asked for but not found, so a typo is reported instead of
 * silently producing a smaller model. Call `prune()` afterwards to drop the unused data.
 */
export function keepChildren(parent: Node, keep: readonly string[]): { missing: string[] } {
  const wanted = new Set(keep);
  const found = new Set<string>();
  for (const child of parent.listChildren()) {
    if (wanted.has(child.getName())) found.add(child.getName());
    else parent.removeChild(child);
  }
  return { missing: keep.filter((name) => !found.has(name)) };
}

/**
 * Adds a plain box mesh (12 triangles) spanning `min` to `max` in `parent`'s space, with its own
 * flat material: a stand-in for a part that is too detailed to keep (a perforated mesh panel).
 */
export function addBox(
  document: Document,
  parent: Node,
  box: { name: string; min: vec3; max: vec3; color: [number, number, number] },
): Node {
  const [x0, y0, z0] = box.min;
  const [x1, y1, z1] = box.max;
  if (!(x1 >= x0 && y1 >= y0 && z1 >= z0)) throw new Error(`Box "${box.name}" has max below min.`);
  // prettier-ignore
  const corners = [
    x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0,
    x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1,
  ];
  // prettier-ignore
  const faces = [
    0, 2, 1, 0, 3, 2, // -z
    4, 5, 6, 4, 6, 7, // +z
    0, 1, 5, 0, 5, 4, // -y
    3, 6, 2, 3, 7, 6, // +y
    0, 4, 7, 0, 7, 3, // -x
    1, 2, 6, 1, 6, 5, // +x
  ];
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  const position = document
    .createAccessor(`${box.name}_position`)
    .setType("VEC3")
    .setArray(new Float32Array(corners))
    .setBuffer(buffer);
  const indices = document
    .createAccessor(`${box.name}_indices`)
    .setType("SCALAR")
    .setArray(new Uint16Array(faces))
    .setBuffer(buffer);
  const material = document
    .createMaterial(`${box.name}_material`)
    .setBaseColorFactor([...box.color, 1])
    .setMetallicFactor(0.2)
    .setRoughnessFactor(0.8);
  const primitive = document
    .createPrimitive()
    .setAttribute("POSITION", position)
    .setIndices(indices)
    .setMaterial(material);
  const node = document
    .createNode(box.name)
    .setMesh(document.createMesh(box.name).addPrimitive(primitive));
  parent.addChild(node);
  return node;
}
