"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Anonymous aggregate view counter (2026-12-20) — "just number".
//
// Sends ONLY {kind:"pageview"|"visit"} to /api/view. No identifier,
// no cookie, no page path, no referrer, no fingerprint is sent or
// stored anywhere. A sessionStorage flag on the visitor's own device
// (never transmitted) marks the first page of a browser session as
// a "visit"; later pages in the same session are page views only.
// The flag disappears when the browser session ends. Visitors with
// Do Not Track on are not counted at all. Public content pages
// only — never /admin, /cart, /checkout or /api.

const PUBLIC_PATH =
  /^\/(?:$|(?:shop|products|tshirts|cushions|bundles|about|faq|contact|privacy|cookies|terms|returns|shipping|accessibility)(?:\/|$))/;
const SESSION_FLAG = "inewton-visit-counted";

export default function ViewCounter() {
  const pathname = usePathname();
  const lastCounted = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || !PUBLIC_PATH.test(pathname)) return;
    if (lastCounted.current === pathname) return;
    lastCounted.current = pathname;
    try {
      if (navigator.doNotTrack === "1") return;
      let kind: "pageview" | "visit" = "pageview";
      try {
        if (!sessionStorage.getItem(SESSION_FLAG)) {
          sessionStorage.setItem(SESSION_FLAG, "1");
          kind = "visit";
        }
      } catch {
        // Storage blocked: count a page view only, never guess a visit.
      }
      fetch("/api/view", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind }),
        credentials: "same-origin",
        keepalive: true,
      }).catch(() => {
        // Counting must never affect the page.
      });
    } catch {
      // Counting must never affect the page.
    }
  }, [pathname]);

  return null;
}
