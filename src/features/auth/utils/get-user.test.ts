import { afterEach, describe, expect, it, vi } from "vitest";
import { User } from "oidc-client-ts";
import { getUser } from "./get-user";

const authority = "https://auth.example.com/realms/karas";
const clientId = "karas-frontend";

function stubOidcEnv() {
  vi.stubEnv("VITE_AUTHORITY", authority);
  vi.stubEnv("VITE_CLIENT_ID", clientId);
}

afterEach(() => {
  sessionStorage.clear();
});

describe("getUser", () => {
  it("returns null when no session is stored", () => {
    stubOidcEnv();
    expect(getUser()).toBeNull();
  });

  it("reads the oidc-client-ts user for the configured authority and client", () => {
    stubOidcEnv();
    const user = new User({
      access_token: "access-token",
      token_type: "Bearer",
      profile: { sub: "user-1", iss: authority, aud: clientId, exp: 0, iat: 0, preferred_username: "cashier" },
    });
    sessionStorage.setItem(`oidc.user:${ authority }:${ clientId }`, user.toStorageString());

    const stored = getUser();

    expect(stored?.access_token).toBe("access-token");
    expect(stored?.profile.sub).toBe("user-1");
    expect(stored?.profile.preferred_username).toBe("cashier");
  });

  it("ignores sessions stored for a different client", () => {
    stubOidcEnv();
    const user = new User({ access_token: "x", token_type: "Bearer", profile: { sub: "u", iss: authority, aud: "other", exp: 0, iat: 0 } });
    sessionStorage.setItem(`oidc.user:${ authority }:other`, user.toStorageString());

    expect(getUser()).toBeNull();
  });
});
