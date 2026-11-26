"use client";

import { useEffect } from "react";
import { recordVisit } from "@/actions/analytics";
import { calendarDay } from "@/lib/dates";

const VISIT_AFTER_MS = 5_000;
const VISITOR_KEY = "sbm:visitor";
const BOT_USER_AGENT = /bot|crawl|spider|slurp|preview|headless|phantom|puppeteer|playwright|selenium|lighthouse/i;

function visitorId(): string {
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

// Counts a site visit (or a product page view, when productId is given) once the page has been
// on screen for 5 seconds. The server counts each visitor once a day; the local note just saves
// calling it again the same day.
export function useRecordVisit(productId?: string) {
  useEffect(() => {
    if (navigator.webdriver || BOT_USER_AGENT.test(navigator.userAgent)) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const seenKey = `sbm:visited:${productId ?? "site"}`;

    const send = () => {
      try {
        const day = calendarDay();
        if (localStorage.getItem(seenKey) === day) return;
        recordVisit({ visitorId: visitorId(), productId })
          .then((res) => res.ok && localStorage.setItem(seenKey, day))
          .catch(() => {});
      } catch {
        // Storage blocked (private mode on some browsers): skip rather than miscount.
      }
    };

    // Only time spent with the page on screen counts; switching tabs restarts the 5 seconds.
    const onVisibility = () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") timer = setTimeout(send, VISIT_AFTER_MS);
    };

    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [productId]);
}

/** Drop into the public site layout to count unique daily visitors. */
export function VisitTracker() {
  useRecordVisit();
  return null;
}
