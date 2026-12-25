import { describe, expect, it, vi } from "vitest";
import { mapLimited } from "../src/shared/concurrency.ts";
import { listRepos } from "../src/shared/github.ts";
import { request, UnavailableError } from "../src/shared/http.ts";

const URL = "https://example.com/x";
const readText = (response: Response) => {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
};

describe("request", () => {
  it("sends the request again until there is an answer", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(new Response("text"));
    expect(await request(URL, readText, { fetch, retryDelayMs: 0 })).toBe("text");
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("gives the address and the last reason when no attempt helped", async () => {
    const cause = new Error("connection reset");
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValue(new TypeError("fetch failed", { cause }));
    const failed = request(URL, readText, { fetch, attempts: 2, retryDelayMs: 0 });
    await expect(failed).rejects.toBeInstanceOf(UnavailableError);
    await expect(failed).rejects.toMatchObject({
      reason: "connection reset",
      message: `${URL}: connection reset`,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("waits longer before each new attempt", async () => {
    vi.useFakeTimers();
    try {
      const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue("offline");
      const failed = expect(request(URL, readText, { fetch, retryDelayMs: 1000 })).rejects.toThrow(
        `${URL}: offline`,
      );
      await vi.advanceTimersByTimeAsync(999);
      expect(fetch).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetch).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetch).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetch).toHaveBeenCalledTimes(3);
      await failed;
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops an attempt that takes too long", async () => {
    const fetch = (_: unknown, init?: RequestInit) =>
      new Promise<Response>((_done, fail) => {
        init?.signal?.addEventListener("abort", () => fail(init.signal?.reason as Error));
      });
    await expect(
      request(URL, readText, { fetch, attempts: 1, timeoutMs: 5 }),
    ).rejects.toBeInstanceOf(UnavailableError);
  });

  it("closes the connection when the body is not read", async () => {
    const cancel = vi.fn();
    const fetch = async () => new Response(new ReadableStream({ cancel }));
    expect(await request(URL, ({ status }) => status, { fetch })).toBe(200);
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe("mapLimited", () => {
  it("keeps the order and never runs more than the limit at once", async () => {
    let running = 0;
    let most = 0;
    const results = await mapLimited([30, 10, 20, 0, 5], 2, async (ms) => {
      most = Math.max(most, ++running);
      await new Promise((done) => setTimeout(done, ms));
      running--;
      return ms * 2;
    });
    expect(results).toEqual([60, 20, 40, 0, 10]);
    expect(most).toBe(2);
  });

  it("fails when one item fails", async () => {
    const run = async (item: number) => {
      if (item === 2) throw new Error("two");
    };
    await expect(mapLimited([1, 2, 3], 2, run)).rejects.toThrow("two");
  });
});

describe("listRepos", () => {
  it("lists each repository once and skips other sites", () => {
    const links = ["https://github.com/a/Menu", "https://example.com/x", "https://github.com/A/menu.git"];
    expect(listRepos(links).map(({ key }) => key)).toEqual(["github.com/a/menu"]);
  });
});
