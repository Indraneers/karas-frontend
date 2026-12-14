import { userManager } from "@/features/auth/config/oidc-config";
import { getUser } from "@/features/auth/utils/get-user";

let renewing: Promise<string | null> | null = null;
let leaving = false;

// Sends the person back through sign-in, landing on the page they were on.
export function signInAgain() {
  if (leaving) return;
  leaving = true;
  void userManager.removeUser().finally(() => {
    void userManager.signinRedirect({ redirect_uri: window.location.href });
  });
}

// Renews the token once, shared by every caller; signs out if it can't.
export function renewToken(): Promise<string | null> {
  if (!renewing) {
    renewing = userManager
      .signinSilent()
      .then((user) => user?.access_token ?? null)
      .catch(() => null)
      .then((token) => {
        if (!token) signInAgain();
        return token;
      })
      .finally(() => {
        renewing = null;
      });
  }
  return renewing;
}

// A valid token, renewed first when it is expired or about to be.
export async function freshToken(): Promise<string | null> {
  const user = getUser();
  if (!user) return null;
  if ((user.expires_in ?? 0) > 30) return user.access_token;
  return renewToken();
}

// After the laptop wakes or the tab comes back, check the session before anyone taps.
export function watchSession() {
  const check = () => {
    if (document.visibilityState !== "visible") return;
    const user = getUser();
    if (user && (user.expires_in ?? 0) <= 30) void renewToken();
  };
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  return () => {
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("focus", check);
    window.removeEventListener("online", check);
  };
}
