"use client";

import { useCallback, useState } from "react";
import { subscribeToCircle } from "@/actions/circle";
import { trackCircleSubscribe } from "@/lib/analytics";

export type CircleStatus = "idle" | "loading" | "success" | "error";

/**
 * Shared submit logic for the SBM Circle forms (popup + inline).
 * Captures the subscribe intent, always resolving to "success" once the
 * request completes (email delivery is best-effort on the server).
 */
export function useCircleSubscribe(source: "popup" | "inline") {
  const [status, setStatus] = useState<CircleStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (contact: string) => {
      const value = contact.trim();
      if (value.length < 6) {
        setError("Please enter a valid email or WhatsApp number.");
        setStatus("error");
        return false;
      }
      setError(null);
      setStatus("loading");
      try {
        await subscribeToCircle({ contact: value, source });
      } catch {
        // Intent is captured server-side regardless — still show success.
      }
      trackCircleSubscribe(source);
      setStatus("success");
      return true;
    },
    [source],
  );

  return { status, error, submit, setStatus };
}
