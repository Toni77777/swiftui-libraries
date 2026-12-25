import { type GitHubRepo, rawUrl } from "../shared/github.ts";
import { request, type RequestOptions } from "../shared/http.ts";
import { type ImageSize, readImageSize } from "./image.ts";

const README_NAMES = [
  "README.md",
  "readme.md",
  "Readme.md",
  "README.markdown",
  ".github/README.md",
  "docs/README.md",
];

/** Enough for the size of a picture, even after a large EXIF block. */
const MAX_HEAD_BYTES = 256 * 1024;

const isTemporary = (status: number) => status >= 500 || status === 408 || status === 429;

/** Returns null when the address has nothing to give, throws `UnavailableError` when it may. */
function load<T>(
  url: string,
  read: (response: Response) => Promise<T>,
  options: RequestOptions,
): Promise<T | null> {
  return request<T | null>(
    url,
    (response) => {
      if (response.ok) return read(response);
      if (isTemporary(response.status)) throw new Error(`HTTP ${response.status}`);
      return null;
    },
    { retryDelayMs: 2000, ...options },
  );
}

/** Returns an empty text when the repository has no README. */
export async function loadReadme(repo: GitHubRepo, options: RequestOptions): Promise<string> {
  for (const name of README_NAMES) {
    const text = await load(rawUrl(repo, name), (response) => response.text(), options);
    if (text !== null) return text;
  }
  return "";
}

/** Downloads only as much of the picture as its size needs. */
async function readSize(response: Response): Promise<ImageSize | null> {
  let head = new Uint8Array();
  for await (const chunk of response.body ?? []) {
    const joined = new Uint8Array(head.length + chunk.length);
    joined.set(head);
    joined.set(chunk, head.length);
    head = joined;
    const size = readImageSize(head);
    // Leaving the loop closes the connection.
    if (size || head.length >= MAX_HEAD_BYTES) return size;
  }
  return null;
}

/** Returns null when the picture is missing or is not a picture. */
export function loadImageSize(url: string, options: RequestOptions): Promise<ImageSize | null> {
  return load(url, readSize, options);
}
