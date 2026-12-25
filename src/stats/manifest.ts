import type { Platform } from "../catalog/types.ts";

/** Names in Package.swift and on the site, in the order the site shows them. */
const PLATFORMS = [
  ["iOS", "iOS"],
  ["macOS", "macOS"],
  ["tvOS", "tvOS"],
  ["watchOS", "watchOS"],
  ["visionOS", "visionOS"],
  ["macCatalyst", "Mac Catalyst"],
] as const;

/** Strings stay, because an address in a string also has "//". */
function stripComments(swift: string): string {
  return swift.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (match) =>
    match.startsWith('"') ? match : " ",
  );
}

/** ".v10_15" and "10.15" -> "10.15", ".v13" and "13.0" -> "13". */
function readVersion(argument: string): string | null {
  const version = /\bv(\d+(?:_\d+)*)\s*$/.exec(argument)?.[1] ?? /"(\d+(?:\.\d+)*)"/.exec(argument)?.[1];
  return version?.replaceAll("_", ".").replace(/(?:\.0)+$/, "") ?? null;
}

/**
 * Reads the `platforms` list of a Package.swift. The list sets minimum versions, so a
 * platform that is not in it may still work. Returns an empty array when there is no list,
 * and null when the list is not written out and can't be read without running Swift.
 */
export function parsePlatforms(manifest: string): Platform[] | null {
  const swift = stripComments(manifest)
    // Conditions of targets and dependencies: `.when(platforms: [.macOS])`.
    .replace(/\.when\s*\([^)]*\)/g, " ");
  if (!/\bPackage\s*\(/.test(swift)) return null;
  if (!/\bplatforms\s*[:=]/.test(swift)) return [];

  const list = /\bplatforms\s*[:=]\s*\[([^\]]*)\]/.exec(swift)?.[1];
  if (list === undefined) return null;
  const versions = new Map<string, string | null>();
  for (const [, name = "", argument = ""] of list.matchAll(/\.(\w+)\s*\(([^)]*)\)/g)) {
    versions.set(name, readVersion(argument));
  }
  // The list has something in it, but not in the usual form.
  if (versions.size === 0 && list.trim() !== "") return null;
  return PLATFORMS.flatMap(([key, name]) => {
    const minVersion = versions.get(key);
    return minVersion === undefined ? [] : [{ name, minVersion }];
  });
}
