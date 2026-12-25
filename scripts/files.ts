import { readFile, writeFile } from "node:fs/promises";
import { README_URL } from "../src/catalog/source.ts";
import { request } from "../src/shared/http.ts";

/** Reads the public README, or a local file when its path is given. */
export async function loadReadme(path?: string): Promise<string> {
  if (path) return readFile(path, "utf8");
  return request(README_URL, (response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  });
}

const dataUrl = (file: string) => new URL(`../data/${file}`, import.meta.url);

export async function writeJson(file: string, value: unknown): Promise<void> {
  await writeFile(dataUrl(file), `${JSON.stringify(value, null, 2)}\n`);
}

/** Returns null when the file does not exist yet. */
export async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(dataUrl(file), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
