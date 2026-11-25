import { describe, expect, it, vi } from "vitest";
vi.mock("open-sse/services/lazyRuntime.js", () => ({ loadRuntimeDep: vi.fn() }));
import { loadRuntimeDep } from "open-sse/services/lazyRuntime.js";
import { claudeWebFetch } from "../../src/lib/claudeTeam/webFetch.js";

describe("Claude admin web transport", () => {
  it("keeps proxy, headers, method and body while refusing redirects", async () => {
    const close = vi.fn();
    const fetch = vi.fn(async () => new Response('{"ok":true}', { headers: { "content-type": "application/json" } }));
    const createSession = vi.fn(async () => ({ fetch, close }));
    loadRuntimeDep.mockResolvedValue({ createSession });
    const headers = { Cookie: "sessionKey=test" };
    const signal = new AbortController().signal;
    const response = await claudeWebFetch("https://claude.ai/api/account", { method: "PUT", headers, body: "{}", signal }, "http://proxy:8080");
    expect(createSession).toHaveBeenCalledWith({ browser: "chrome_146", os: "macos", proxy: "http://proxy:8080" });
    expect(fetch).toHaveBeenCalledWith("https://claude.ai/api/account", { method: "PUT", headers, body: "{}", signal, redirect: "error", timeout: 25000 });
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(close).toHaveBeenCalledOnce();
  });
  it("closes failed requests without replaying them and rejects other origins", async () => {
    const close = vi.fn();
    const fetch = vi.fn().mockRejectedValue(new Error("network failure"));
    loadRuntimeDep.mockResolvedValue({ createSession: vi.fn(async () => ({ fetch, close })) });
    await expect(claudeWebFetch("https://claude.ai/api/account", { method: "PUT" })).rejects.toThrow("network failure");
    expect(fetch).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    await expect(claudeWebFetch("https://example.com/api/account")).rejects.toThrow("Invalid Claude admin origin");
  });
});
