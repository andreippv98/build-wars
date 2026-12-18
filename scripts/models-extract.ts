/**
 * Cuts one object out of a larger scene file, without touching the geometry it keeps.
 *
 *   pnpm models:extract <in.glb> <out.glb> --parent <node> --keep-file <names.txt>
 *        [--box <name>@<minx,miny,minz>@<maxx,maxy,maxz>@<r,g,b>]...
 *
 *   --parent      the node whose children are the scene's objects (e.g. GLTF_SceneRootNode)
 *   --keep-file   text file with one child name per line to keep; # starts a comment
 *   --box         adds a plain box in the parent's units, e.g. to stand in for a mesh panel
 *                 too detailed to keep
 *
 * Unused meshes, materials and textures are pruned. Then run `pnpm models:align` and
 * `pnpm models:import`. Recipes for models made this way: docs/model-recipes.md.
 */
import { readFile } from "node:fs/promises";
import { NodeIO, type vec3 } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";
import { addBox, findNodeByName, keepChildren } from "@/lib/models/extract";

function numbers(text: string, count: number): number[] {
  const parts = text.split(",").map(Number);
  if (parts.length !== count || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`Expected ${count} numbers, got "${text}".`);
  }
  return parts;
}

async function main(argv: string[]): Promise<number> {
  const [input, output, ...rest] = argv;
  if (!input || !output) {
    console.error(
      "Usage: pnpm models:extract <in.glb> <out.glb> --parent <node> --keep-file <names.txt> [--box name@min@max@rgb]",
    );
    return 1;
  }
  let parentName = "";
  let keepFile = "";
  const boxes: { name: string; min: vec3; max: vec3; color: [number, number, number] }[] = [];
  for (let i = 0; i < rest.length; i += 2) {
    const [flag, value] = [rest[i], rest[i + 1]];
    if (value === undefined) throw new Error(`${flag} needs a value.`);
    if (flag === "--parent") parentName = value;
    else if (flag === "--keep-file") keepFile = value;
    else if (flag === "--box") {
      const [name, min, max, rgb] = value.split("@");
      if (!name || !min || !max || !rgb) throw new Error(`Bad --box "${value}".`);
      boxes.push({
        name,
        min: numbers(min, 3) as vec3,
        max: numbers(max, 3) as vec3,
        color: numbers(rgb, 3) as [number, number, number],
      });
    } else throw new Error(`Unknown option ${flag}.`);
  }
  if (!parentName || !keepFile) throw new Error("--parent and --keep-file are required.");

  const keep = (await readFile(keepFile, "utf8"))
    .split("\n")
    .map((line) => line.replace(/#.*/, "").trim())
    .filter(Boolean);

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const document = await io.read(input);
  const parent = findNodeByName(document, parentName);
  const { missing } = keepChildren(parent, keep);
  if (missing.length > 0) {
    throw new Error(`Not found under "${parentName}": ${missing.join(", ")}. Nothing written.`);
  }
  for (const box of boxes) addBox(document, parent, box);
  await document.transform(prune());
  await io.write(output, document);
  console.log(
    `Wrote ${output}: kept ${keep.length} objects${boxes.length ? `, added ${boxes.length} box(es)` : ""}.`,
  );
  return 0;
}

if (require.main === module) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    },
  );
}
