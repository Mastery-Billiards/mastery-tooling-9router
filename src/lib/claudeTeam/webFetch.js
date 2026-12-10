import { loadRuntimeDep } from "open-sse/services/lazyRuntime.js";

// Claude's web API checks the TLS fingerprint as well as the User-Agent.
// A separate session per request prevents cookies leaking between admins.
export async function claudeWebFetch(url, options = {}, proxyUrl = "") {
  if (new URL(url).origin !== "https://claude.ai") throw new Error("Invalid Claude admin origin");
  const { createSession } = await loadRuntimeDep("wreq-js");
  const session = await createSession({ browser: "chrome_146", os: "macos", ...(proxyUrl ? { proxy: proxyUrl } : {}) });
  try {
    const response = await session.fetch(url, {
      method: options.method || "GET", headers: options.headers, body: options.body,
      redirect: "error", timeout: 25000, signal: options.signal,
    });
    return new Response(await response.arrayBuffer(), {
      status: response.status, headers: new Headers(response.headers),
    });
  } finally {
    await session.close();
  }
}

claudeWebFetch.proxyCapable = true;
