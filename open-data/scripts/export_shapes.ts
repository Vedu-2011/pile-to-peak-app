// Writes the candidate shapes (geometry only) that both programs use. Usage: tsx scripts/export_shapes.ts <spanIn> <out.json>
import { writeFileSync } from "node:fs";
import { allShapes } from "../engine/lib/index";
const [span, out] = [Number(process.argv[2]), process.argv[3]!];
const shapes = allShapes(span);
writeFileSync(out, JSON.stringify(shapes));
console.log(shapes.length, "shapes,", new Set(shapes.map((s) => s.id)).size, "unique ids ->", out);
