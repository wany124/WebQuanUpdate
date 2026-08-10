import { useEffect } from "react";
import { useLocation } from "wouter";

/** Silent public-site beacon. Does not render UI or expose analytics. */
export function VisitorTracker() {
  const [pathname] = useLocation();

  useEffect(() => {
    if (
      pathname.startsWith("/editor") ||
      pathname.startsWith("/auth") ||
      pathname.startsWith("/login")
    ) {
      return;
    }

    const key = "visitor-map-tracked";
    const last = sessionStorage.getItem(key);
    const now = Date.now();
    if (last && now - Number(last) < 5 * 60 * 1000) return;

    sessionStorage.setItem(key, String(now));
    void fetch("/api/visitor-map/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {
      /* ignore tracking failures */
    });
  }, [pathname]);

  return null;
}
