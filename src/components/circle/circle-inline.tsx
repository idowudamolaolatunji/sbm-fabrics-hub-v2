"use client";

import { useCircleSubscribe } from "./use-circle-subscribe";
import { CircleForm, CircleSuccess } from "./circle-parts";

const NAVY = "#1E2A78";
const ORANGE = "#E8762C";

const BENEFITS = [
  "Early access to new Ankara and Austrian Lace collections",
  "Exclusive wholesale notices before public listing",
  "First look at Aso-ebi coordination collections",
];

/** Permanent homepage section — sits between testimonials and the footer. */
export function CircleInline() {
  const { status, error, submit } = useCircleSubscribe("inline");

  return (
    <section aria-label="Join the SBM Circle" className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2">
        {/* LEFT — the pitch */}
        <div
          className="flex flex-col justify-center px-7 py-12 sm:px-14 md:px-14 md:py-[72px]"
          style={{ background: NAVY }}
        >
          <div className="circle-weave h-1 w-12 rounded-sm" aria-hidden />
          <p
            className="mt-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.14em]"
            style={{ color: ORANGE }}
          >
            The Inner Circle
          </p>
          <h2 className="mt-3.5 font-serif text-[28px] font-medium italic leading-[1.1] text-white md:text-[42px]">
            Join the SBM Circle.
          </h2>
          <p className="mt-1.5 font-serif text-[20px] text-white/60">
            Fabric before the world sees it.
          </p>
          <p className="mt-5 max-w-[380px] font-sans text-[14px] leading-[1.8] text-white/70">
            Be the first to see exclusive Ankara collections, limited Austrian
            Lace arrivals, and wholesale offers — before they reach the shop. SBM
            Circle members get early access. Always.
          </p>
          <ul className="mt-6 space-y-2.5">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-2.5">
                <span
                  className="mt-[6px] inline-block h-1 w-1 shrink-0 rotate-45 rounded-[1px]"
                  style={{ background: ORANGE }}
                  aria-hidden
                />
                <span className="font-sans text-[13px] text-white/80">{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* RIGHT — the form */}
        <div
          className="flex flex-col justify-center px-7 py-12 sm:px-14 md:px-14 md:py-[72px]"
          style={{ background: "#F7F1E8" }}
        >
          {status === "success" ? (
            <CircleSuccess variant="inline" />
          ) : (
            <>
              <p
                className="mb-5 font-sans text-[12px] font-medium uppercase tracking-[0.1em]"
                style={{ color: ORANGE }}
              >
                Your Details
              </p>
              <CircleForm
                status={status}
                error={error}
                onSubmit={submit}
                inputHeight="h-[52px]"
                buttonHeight="h-[52px]"
              />
              <p className="mt-3.5 font-sans text-[11px]" style={{ color: "#AAAAAA" }}>
                No spam. Unsubscribe any time. Privacy respected.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
