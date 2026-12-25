import type { Platform } from "../../catalog/types.ts";

/** 950 -> "950", 8214 -> "8.2k", 12000 -> "12k". */
export function formatStars(stars: number): string {
  if (stars < 1000) return String(stars);
  return `${(stars / 1000).toFixed(1).replace(/\.0$/, "")}k`;
}

/** The first versions with SwiftUI. visionOS has had it from the start. */
const SWIFTUI_SINCE: Record<string, string> = {
  iOS: "13",
  macOS: "10.15",
  tvOS: "13",
  watchOS: "6",
  "Mac Catalyst": "13",
};

/**
 * The minimum version stands only on iOS, the others keep it in the hint. Some packages
 * list a version older than SwiftUI, the badge then shows the first one with SwiftUI.
 */
export function platformBadge({ name, minVersion }: Platform): { label: string; hint: string } {
  if (minVersion === null) return { label: name, hint: `${name}, from Package.swift` };
  const first = SWIFTUI_SINCE[name];
  const raised =
    first !== undefined && minVersion.localeCompare(first, "en", { numeric: true }) < 0;
  const version = raised ? first : minVersion;
  return {
    label: name === "iOS" ? `iOS ${version}+` : name,
    hint: `${name} ${version} or later, ${raised ? "the first with SwiftUI" : "from Package.swift"}`,
  };
}

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-08-20T13:13:16Z" -> "Aug 2026". */
export function formatMonth(date: string): string {
  return MONTH.format(new Date(date));
}
