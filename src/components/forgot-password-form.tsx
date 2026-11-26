"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/actions/auth";

export function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = (e.currentTarget.elements.namedItem("email") as HTMLInputElement).value.trim();
    setLoading(true);
    const result = await requestPasswordReset({ email }).catch(() => ({
      ok: false as const,
      error: "Something went wrong. Please try again.",
    }));
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSentTo(email);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--indigo-deep)] px-4">
      <div className="weave-texture-light pointer-events-none fixed inset-0 opacity-50" aria-hidden />
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-elegant)]">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <span className="font-serif text-lg font-bold text-primary">SBM Fabrics Hub</span>
        </Link>
        <h1 className="mt-6 text-center font-serif text-2xl font-bold text-foreground">Forgot password</h1>

        {sentTo ? (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            If <span className="font-medium text-foreground">{sentTo}</span> is an admin account, a reset link is on
            its way. It expires in 30 minutes, so check your inbox (and spam folder) soon.
          </p>
        ) : (
          <>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Enter your admin email and we'll send you a link to choose a new password.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  className="mt-1.5"
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "Sending…" : "Send reset link"}
              </Button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/login" className="hover:text-primary">← Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
