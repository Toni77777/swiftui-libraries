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

/** Negative when `a` is older: "9" < "10.15" < "11". */
export function compareVersions(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true });
}

/** Some packages list a version older than SwiftUI, the first one with SwiftUI then replaces it. */
function raiseToSwiftUI(name: string, minVersion: string): { version: string; raised: boolean } {
  const first = SWIFTUI_SINCE[name];
  const raised = first !== undefined && compareVersions(minVersion, first) < 0;
  return { version: raised ? first : minVersion, raised };
}

/** The minimum version stands only on iOS, the others keep it in the hint. */
export function platformBadge({ name, minVersion }: Platform): { label: string; hint: string } {
  if (minVersion === null) return { label: name, hint: `${name}, from Package.swift` };
  const { version, raised } = raiseToSwiftUI(name, minVersion);
  return {
    label: name === "iOS" ? `iOS ${version}+` : name,
    hint: `${name} ${version} or later, ${raised ? "the first with SwiftUI" : "from Package.swift"}`,
  };
}

/** The minimum iOS such as "15", or null when Package.swift does not say. */
export function iosVersion(platforms: Platform[]): string | null {
  const minVersion = platforms.find(({ name }) => name === "iOS")?.minVersion ?? null;
  return minVersion === null ? null : raiseToSwiftUI("iOS", minVersion).version;
}

/** "15+", or null when Package.swift does not say. */
export function minimumIos(platforms: Platform[]): string | null {
  const version = iosVersion(platforms);
  return version === null ? null : `${version}+`;
}

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** "2026-08-20T13:13:16Z" -> "Aug 2026". */
export function formatMonth(date: string): string {
  return MONTH.format(new Date(date));
}

const DAY = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/** "2026-08-20T13:13:16Z" -> "Aug 20, 2026". */
export function formatDay(date: string): string {
  return DAY.format(new Date(date));
}
