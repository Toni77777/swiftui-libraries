export interface RequestOptions {
  /** Replaces the global one in tests. */
  fetch?: typeof fetch;
  attempts?: number;
  /** The pause grows by this much before every new attempt. */
  retryDelayMs?: number;
  /** For one attempt. */
  timeoutMs?: number;
}

/** A link whose data could not be loaded. */
export interface Failure {
  url: string;
  reason: string;
}

/** The server gave no clear answer: a network failure, a rate limit or an error on its side. */
export class UnavailableError extends Error {
  readonly reason: string;

  constructor(url: string, reason: string) {
    super(`${url}: ${reason}`);
    this.reason = reason;
  }
}

/** `fetch` hides the reason of a network failure in `cause`. */
function errorMessage(error: unknown): string {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  return cause instanceof Error ? cause.message : String(cause);
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Sends a request and returns what `read` makes of the response. `read` throws when the
 * response is not an answer, and the request is then sent again. Throws `UnavailableError`
 * with the last reason when no attempt gave an answer.
 */
export async function request<T>(
  url: string,
  read: (response: Response) => T | Promise<T>,
  options: RequestOptions = {},
  init: RequestInit = {},
): Promise<T> {
  const {
    fetch: send = fetch,
    attempts = 3,
    retryDelayMs = 1000,
    timeoutMs = 20_000,
  } = options;

  let reason = "";
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) await wait(retryDelayMs * (attempt - 1));
    try {
      const response = await send(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      try {
        return await read(response);
      } finally {
        // An unread body would keep the connection open.
        if (!response.bodyUsed) await response.body?.cancel();
      }
    } catch (error) {
      reason = errorMessage(error);
    }
  }
  throw new UnavailableError(url, reason);
}
