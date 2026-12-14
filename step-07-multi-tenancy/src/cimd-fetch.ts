import type { ClientMetadataResourceFetch } from "@better-auth/oauth-provider";

const CIMD_FETCH_TIMEOUT_MS = 5000;

function isDisallowedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }

  // Block IPv4 loopback, private, link-local, carrier-grade NAT, unspecified,
  // documentation/benchmarking, multicast, and reserved literals (RFC 6890)
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const [, a, b, c] = ipv4Match.map(Number);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    ) {
      return true;
    }
  }

  // Block non-public IPv6 literals (loopback, unspecified, link-local, ULA, NAT64, discard, doc, multicast)
  if (lower.includes(":")) {
    if (
      lower === "::1" ||
      lower === "::" ||
      lower.startsWith("fe80:") ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("::ffff:") ||
      lower.startsWith("64:ff9b:") ||
      lower.startsWith("100:") ||
      lower.startsWith("2001:db8:") ||
      lower.startsWith("ff")
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Workers-compatible Client ID Metadata Document (CIMD) fetcher.
 *
 * `@better-auth/cimd/node` relies on Node-only DNS pinning and sockets that do
 * not exist in Cloudflare Workers (`workerd`). Together with Wrangler's
 * `global_fetch_strictly_public` compatibility flag (which blocks RFC 6890
 * private IPs at the Workers network boundary), this enforces HTTPS-only,
 * credential-free URLs, GET/HEAD methods, a timeout, and `redirect: "manual"`.
 */
export const fetchClientMetadataResource: ClientMetadataResourceFetch = async (
  input,
  init
) => {
  const rawUrl = input instanceof Request ? input.url : String(input);
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("CIMD URL must be a valid absolute URL.");
  }

  if (url.protocol !== "https:") {
    throw new Error("CIMD metadata URL must use HTTPS.");
  }

  if (url.username || url.password) {
    throw new Error("CIMD metadata URL must not contain credentials.");
  }

  if (isDisallowedHostname(url.hostname)) {
    throw new Error("CIMD metadata URL host is not publicly routable.");
  }

  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    throw new Error(`Unsupported HTTP method for CIMD fetch: ${method}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CIMD_FETCH_TIMEOUT_MS);

  const signal = init?.signal
    ? AbortSignal.any([init.signal, controller.signal])
    : controller.signal;

  try {
    return await fetch(url.toString(), {
      ...init,
      method,
      redirect: "manual",
      signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};
