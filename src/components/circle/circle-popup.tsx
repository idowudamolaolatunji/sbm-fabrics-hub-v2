"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCircleSubscribe } from "./use-circle-subscribe";
import { CircleFormBody, CircleSuccess } from "./circle-parts";

const SEEN_KEY = "sbm_circle_seen";
const JOINED_KEY = "sbm_circle_joined";
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const DESKTOP_DELAY = 35_000;
const MOBILE_DELAY = 50_000;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function canShow(): boolean {
  try {
    if (localStorage.getItem(JOINED_KEY) === "true") return false;
    const seen = localStorage.getItem(SEEN_KEY);
    if (seen) {
      const ts = Number(seen);
      if (Number.isFinite(ts) && Date.now() - ts < COOLDOWN_MS) return false;
    }
  } catch {
    /* localStorage unavailable — allow showing */
  }
  return true;
}

export function CirclePopup() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const shownRef = useRef(false);
  const { status, error, submit } = useCircleSubscribe("popup");

  const onContact = pathname.startsWith("/contact");

  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(SEEN_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  }, []);

  const reveal = useCallback(() => {
    if (shownRef.current) return;
    if (!canShow()) return;
    shownRef.current = true;
    setOpen(true);
  }, []);

  const dismiss = useCallback(() => {
    markSeen();
    if (prefersReducedMotion()) {
      setOpen(false);
      return;
    }
    setClosing(true);
    window.setTimeout(() => setOpen(false), 400);
  }, [markSeen]);

  // Trigger logic — timer + (desktop) exit intent.
  useEffect(() => {
    if (onContact) return;
    if (!canShow()) return;

    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const delay = isMobile ? MOBILE_DELAY : DESKTOP_DELAY;

    const timer = window.setTimeout(reveal, delay);

    let onLeave: ((e: MouseEvent) => void) | undefined;
    if (!isMobile) {
      onLeave = (e: MouseEvent) => {
        if (e.clientY <= 0) reveal();
      };
      document.addEventListener("mouseleave", onLeave);
    }

    return () => {
      window.clearTimeout(timer);
      if (onLeave) document.removeEventListener("mouseleave", onLeave);
    };
  }, [onContact, reveal]);

  // On success, mark seen + join, then auto-close after 3s.
  useEffect(() => {
    if (status !== "success") return;
    markSeen();
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(JOINED_KEY, "true");
      } catch {
        /* ignore */
      }
      if (prefersReducedMotion()) {
        setOpen(false);
      } else {
        setClosing(true);
        window.setTimeout(() => setOpen(false), 400);
      }
    }, 3000);
    return () => window.clearTimeout(t);
  }, [status, markSeen]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 ${
        closing ? "circle-fade-out" : "circle-overlay-in"
      }`}
      style={{ background: "rgba(10, 15, 40, 0.72)", backdropFilter: "blur(3px)", WebkitBackdropFilter: "blur(3px)" }}
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Join the SBM Circle"
    >
      <div
        className={`relative w-full max-w-[460px] overflow-hidden rounded-[20px] ${closing ? "" : "circle-card-in"}`}
        style={{
          background: "#F7F1E8",
          boxShadow: "0 32px 80px rgba(10,15,40,0.28), 0 0 0 1px rgba(30,42,120,0.08)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Woven top band */}
        <div className="circle-weave h-1.5 w-full" aria-hidden />

        {/* Close */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close"
          className="absolute right-4 top-3.5 flex h-9 w-9 items-center justify-center rounded-full text-lg transition-colors"
          style={{ color: "rgba(30,42,120,0.45)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(30,42,120,0.07)";
            e.currentTarget.style.color = "rgba(30,42,120,0.9)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "rgba(30,42,120,0.45)";
          }}
        >
          ✕
        </button>

        <div className="px-6 pb-6 pt-7 sm:px-9 sm:pb-8 sm:pt-9">
          {status === "success" ? (
            <CircleSuccess variant="popup" />
          ) : (
            <CircleFormBody
              status={status}
              error={error}
              onSubmit={submit}
            />
          )}
        </div>
      </div>
    </div>
  );
}
