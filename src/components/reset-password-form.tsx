"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword } from "@/actions/auth";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    const confirm = (form.elements.namedItem("confirm") as HTMLInputElement).value;
    if (password.length < 10) {
      toast.error("Please use a password of at least 10 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("The passwords don't match");
      return;
    }
    setLoading(true);
    const result = await resetPassword({ token, password }).catch(() => ({
      ok: false as const,
      error: "Could not reset your password. Please try again.",
    }));
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Password updated. Please sign in.");
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--indigo-deep)] px-4">
      <div className="weave-texture-light pointer-events-none fixed inset-0 opacity-50" aria-hidden />
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-elegant)]">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <span className="font-serif text-lg font-bold text-primary">SBM Fabrics Hub</span>
        </Link>
        <h1 className="mt-6 text-center font-serif text-2xl font-bold text-foreground">Choose a new password</h1>

        {token ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="password">New password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 10 characters"
                  minLength={10}
                  required
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label htmlFor="confirm">Confirm new password</Label>
              <Input
                id="confirm"
                name="confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Type it again"
                minLength={10}
                required
                className="mt-1.5"
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Saving…" : "Save new password"}
            </Button>
          </form>
        ) : (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            This reset link is incomplete.{" "}
            <Link href="/forgot-password" className="font-medium text-primary hover:underline">
              Request a new one
            </Link>
            .
          </p>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/login" className="hover:text-primary">← Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
