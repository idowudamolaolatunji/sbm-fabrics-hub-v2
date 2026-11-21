"use client";

import { useState, type FormEvent } from "react";
import type { CircleStatus } from "./use-circle-subscribe";

const NAVY = "#1E2A78";
const ORANGE = "#E8762C";

function Spinner() {
  return (
    <span className="flex items-center gap-1.5" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="circle-dot h-1.5 w-1.5 rounded-full bg-white"
          style={{ animationDelay: `${i * 0.16}s` }}
        />
      ))}
    </span>
  );
}

function AnimatedCheck() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden>
      <circle
        className="circle-check-path"
        cx="28"
        cy="28"
        r="26.5"
        stroke={ORANGE}
        strokeWidth="2.5"
      />
      <path
        d="M17 29l7 7 15-16"
        stroke={ORANGE}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

const inputBase =
  "w-full rounded-[10px] border-[1.5px] bg-white px-4 font-sans text-sm text-[#1A1A1A] outline-none transition-all placeholder:text-[#AAAAAA]";

const btnBase =
  "w-full rounded-[10px] font-sans text-sm font-semibold tracking-[0.02em] text-white transition-all";

/** Shared input + submit button used by both popup and inline forms. */
export function CircleForm({
  status,
  error,
  onSubmit,
  inputHeight = "h-[50px]",
  buttonHeight = "h-[50px]",
}: {
  status: CircleStatus;
  error: string | null;
  onSubmit: (contact: string) => void | Promise<unknown>;
  inputHeight?: string;
  buttonHeight?: string;
}) {
  const [value, setValue] = useState("");
  const loading = status === "loading";

  const handle = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    void onSubmit(value);
  };

  return (
    <form onSubmit={handle} noValidate>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Email address or WhatsApp number"
        aria-label="Email address or WhatsApp number"
        autoComplete="email"
        required
        className={`${inputBase} ${inputHeight}`}
        style={{ borderColor: "#D4C4A0" }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = ORANGE;
          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(232,118,44,0.14)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = "#D4C4A0";
          e.currentTarget.style.boxShadow = "none";
        }}
      />
      {error && (
        <p className="mt-2 font-sans text-xs" style={{ color: "#C8571A" }}>
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className={`${btnBase} ${buttonHeight} mt-2.5 flex items-center justify-center`}
        style={{ background: ORANGE }}
        onMouseEnter={(e) => {
          if (loading) return;
          e.currentTarget.style.background = "#C8571A";
          e.currentTarget.style.transform = "translateY(-1px)";
          e.currentTarget.style.boxShadow = "0 6px 20px rgba(232,118,44,0.35)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = ORANGE;
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "none";
        }}
      >
        {loading ? <Spinner /> : "Get Early Access"}
      </button>
    </form>
  );
}

/** Popup body: eyebrow → headline → supporting line → copy → form → fine print. */
export function CircleFormBody({
  status,
  error,
  onSubmit,
}: {
  status: CircleStatus;
  error: string | null;
  onSubmit: (contact: string) => void | Promise<unknown>;
}) {
  return (
    <div className="transition-opacity">
      <p
        className="font-sans text-[10px] font-medium uppercase tracking-[0.14em]"
        style={{ color: ORANGE, marginBottom: 14 }}
      >
        An Invitation
      </p>
      <h2
        className="font-serif text-[26px] font-medium italic leading-[1.1] sm:text-[34px]"
        style={{ color: NAVY, margin: 0 }}
      >
        Join the SBM Circle.
      </h2>
      <p
        className="font-serif text-[18px] font-normal leading-[1.3]"
        style={{ color: "rgba(30,42,120,0.65)", marginTop: 4, marginBottom: 14 }}
      >
        Fabric before the world sees it.
      </p>
      <p
        className="font-sans text-[13px] leading-[1.75]"
        style={{ color: "#555555", marginBottom: 24 }}
      >
        Be the first to see exclusive Ankara collections, limited Austrian Lace
        arrivals, and wholesale offers — before they reach the shop. SBM Circle
        members get early access. Always.
      </p>
      <CircleForm status={status} error={error} onSubmit={onSubmit} />
      <p
        className="mt-3 text-center font-sans text-[12px] leading-[1.6]"
        style={{ color: "#AAAAAA" }}
      >
        No spam, ever. Unsubscribe any time. Your details stay private.
      </p>
    </div>
  );
}

/** Success state — used inside the popup card and (compact) in the inline form. */
export function CircleSuccess({ variant }: { variant: "popup" | "inline" }) {
  if (variant === "inline") {
    return (
      <div>
        <div className="circle-weave h-1 w-12 rounded-sm" aria-hidden />
        <p className="mt-4 font-serif text-[16px] italic" style={{ color: NAVY }}>
          You're in the Circle.
        </p>
        <p className="mt-1.5 font-sans text-[13px]" style={{ color: "#555555" }}>
          Early access to new arrivals — coming to you directly.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-6 text-center">
      <AnimatedCheck />
      <h3 className="mt-5 font-serif text-[26px] italic" style={{ color: NAVY }}>
        You're in the Circle.
      </h3>
      <p className="mt-2 font-sans text-[13px]" style={{ color: "#555555" }}>
        Watch your inbox or WhatsApp — exclusive collections come to you first.
      </p>
    </div>
  );
}
