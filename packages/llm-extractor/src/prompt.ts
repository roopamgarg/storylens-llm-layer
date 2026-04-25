import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = dirname(fileURLToPath(import.meta.url));
const templatePath = join(currentDir, "prompts", "extract-events.template.txt");
const template = readFileSync(templatePath, "utf8");

export function buildExtractionPrompt(story: string): string {
  return template.replace("{{STORY}}", story);
}
