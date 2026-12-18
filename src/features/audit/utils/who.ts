import { useAuth } from "react-oidc-context";
import { format } from "date-fns";
import { dateKm, useLang } from "@/lib/i18n";

/**
 * The backend only stores usernames. For your own changes show the name you
 * signed in with; for others the username (all the server knows).
 */
export function useWho() {
  const profile = useAuth().user?.profile;
  const me = profile?.preferred_username;
  const myName = profile?.name?.toString();
  return (username?: string) => (username && username === me && myName ? myName : username ?? "—");
}

/** Same stamp as the Sales and Activity tables: "18 Dec 2026, 1:10 PM". */
export function useStamp() {
  const lang = useLang((s) => s.lang);
  return (d: Date | string) => format(new Date(d), "d MMM yyyy, h:mm a", lang === "km" ? { locale: dateKm } : undefined);
}

/** A date with no time (pay-by dates). */
export function useDay() {
  const lang = useLang((s) => s.lang);
  return (d: Date) => format(d, "d MMM yyyy", lang === "km" ? { locale: dateKm } : undefined);
}
