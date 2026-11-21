"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/actions/auth";

export function LoginForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    setLoading(true);
    const result = await login({ email, password }).catch(() => ({
      ok: false as const,
      error: "Sign in failed",
    }));
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error || "Sign in failed");
      return;
    }
    toast.success("Signed in");
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--indigo-deep)] px-4">
      <div className="weave-texture-light pointer-events-none fixed inset-0 opacity-50" aria-hidden />
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-elegant)]">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <span className="font-serif text-lg font-bold text-primary">SBM Fabrics Hub</span>
        </Link>
        <h1 className="mt-6 text-center font-serif text-2xl font-bold text-foreground">Admin sign in</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">Manage your products and enquiries.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required className="mt-1.5" />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:text-primary">← Back to store</Link>
        </p>
      </div>
    </div>
  );
}