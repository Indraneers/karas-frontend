import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const um = vi.hoisted(() => ({
  signinSilent: vi.fn(),
  removeUser: vi.fn(() => Promise.resolve()),
  signinRedirect: vi.fn(() => Promise.resolve()),
}));
const user = vi.hoisted(() => ({ current: null as null | { access_token: string; expires_in: number } }));

vi.mock("@/features/auth/config/oidc-config", () => ({ userManager: um }));
vi.mock("@/features/auth/utils/get-user", () => ({ getUser: () => user.current }));

// fresh module each test: it keeps "already renewing" and "already leaving" flags
async function load() {
  vi.resetModules();
  return import("./session");
}

beforeEach(() => {
  vi.clearAllMocks();
  user.current = null;
});
afterEach(() => vi.restoreAllMocks());

describe("freshToken", () => {
  it("is null when nobody is signed in", async () => {
    const { freshToken } = await load();
    expect(await freshToken()).toBeNull();
    expect(um.signinSilent).not.toHaveBeenCalled();
  });

  it("uses the current token while it has more than 30s left", async () => {
    user.current = { access_token: "a", expires_in: 300 };
    const { freshToken } = await load();
    expect(await freshToken()).toBe("a");
    expect(um.signinSilent).not.toHaveBeenCalled();
  });

  it("renews first when the token is about to expire (laptop just woke)", async () => {
    user.current = { access_token: "old", expires_in: 5 };
    um.signinSilent.mockResolvedValue({ access_token: "new" });
    const { freshToken } = await load();
    expect(await freshToken()).toBe("new");
  });
});

describe("renewToken", () => {
  it("shares one renewal between many requests firing at once", async () => {
    let resolve!: (v: unknown) => void;
    um.signinSilent.mockReturnValue(new Promise((r) => (resolve = r)));
    const { renewToken } = await load();
    const all = Promise.all([renewToken(), renewToken(), renewToken()]);
    resolve({ access_token: "t" });
    expect(await all).toEqual(["t", "t", "t"]);
    expect(um.signinSilent).toHaveBeenCalledTimes(1);
  });

  it("renews again after the previous renewal finished", async () => {
    um.signinSilent.mockResolvedValue({ access_token: "t" });
    const { renewToken } = await load();
    await renewToken();
    await renewToken();
    expect(um.signinSilent).toHaveBeenCalledTimes(2);
  });

  it("sends the person to sign in when the session has ended, instead of freezing", async () => {
    um.signinSilent.mockRejectedValue(new Error("login_required"));
    const { renewToken } = await load();
    expect(await renewToken()).toBeNull();
    await vi.waitFor(() => expect(um.signinRedirect).toHaveBeenCalledTimes(1));
    expect(um.removeUser).toHaveBeenCalled();
    expect(um.signinRedirect).toHaveBeenCalledWith({ redirect_uri: window.location.href });
  });

  it("redirects only once even if several renewals fail", async () => {
    um.signinSilent.mockRejectedValue(new Error("x"));
    const { renewToken } = await load();
    await renewToken();
    await renewToken();
    await vi.waitFor(() => expect(um.signinRedirect).toHaveBeenCalled());
    expect(um.signinRedirect).toHaveBeenCalledTimes(1);
  });
});

describe("watchSession", () => {
  it("renews on focus when the token ran out while away", async () => {
    user.current = { access_token: "old", expires_in: -100 };
    um.signinSilent.mockResolvedValue({ access_token: "new" });
    const { watchSession } = await load();
    const stop = watchSession();
    window.dispatchEvent(new Event("focus"));
    expect(um.signinSilent).toHaveBeenCalledTimes(1);
    stop();
  });

  it("does nothing on focus while the token is still good, or after stopping", async () => {
    user.current = { access_token: "a", expires_in: 600 };
    const { watchSession } = await load();
    const stop = watchSession();
    window.dispatchEvent(new Event("focus"));
    expect(um.signinSilent).not.toHaveBeenCalled();
    stop();
    user.current = { access_token: "a", expires_in: 0 };
    window.dispatchEvent(new Event("online"));
    expect(um.signinSilent).not.toHaveBeenCalled();
  });
});
