import { promises as fs } from "node:fs";
import path from "node:path";

const outputDirectory = path.join(process.cwd(), "src", "app", "api");

await fs.rm(outputDirectory, { recursive: true, force: true });

console.log(`Cleared generated API output at ${outputDirectory}`);
