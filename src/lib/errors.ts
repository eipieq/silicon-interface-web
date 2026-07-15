import { toast } from "@/lib/toast";

import { ApiError } from "./api";

// Error voice — calm and human, not a stack dump. Prefixed `stderr:` so
// failures still read as system lines; body uses normal sentence case.

/** Network/fetch failures surface as `TypeError: Failed to fetch` (or similar)
 *  which is meaningless to a person. Detect them so we can humanize. */
function isNetworkError(e: unknown): boolean {
  if (e instanceof TypeError) return true;
  const msg = e instanceof Error ? e.message : String(e ?? "");
  return /failed to fetch|networkerror|load failed|network request failed/i.test(
    msg,
  );
}

/** Capitalize the first letter; leave the rest alone. */
function sentenceCase(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Pull a human message out of whatever was thrown. */
function humanize(e: unknown): string {
  if (isNetworkError(e)) return "Can't reach the network. Check your connection.";
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return String(e ?? "Something went wrong");
}

/** Format any message as a mono `stderr: <message>` line. Trailing
 *  punctuation is trimmed so it doesn't fight the prefix. */
export function stderr(message: string): string {
  const clean = sentenceCase(
    message
      .trim()
      .replace(/[.!]+$/, "")
      .replace(/!/g, ""),
  );
  return `stderr: ${clean}`;
}

/** Drop-in for `toast.error(...)` that formats API/network errors as
 *  `stderr: …`. Pass a thrown value or a raw string. */
export function toastError(e: unknown): void {
  const message = typeof e === "string" ? e : humanize(e);
  toast.error(stderr(message), {
    className: "font-mono",
  });
}
