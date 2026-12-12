"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, EyeOff, KeyRound, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { updateSiteSettings } from "@/actions/settings";
import { changePassword } from "@/actions/auth";
import { siteSettingsQuery } from "@/lib/queries";
import { unwrap } from "@/lib/action-result";
import type { SiteSettings } from "@/lib/types";

function useSettingsForm() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(siteSettingsQuery);
  const [form, setForm] = useState<SiteSettings | null>(null);

  useEffect(() => {
    if (data?.settings && !form) setForm(data.settings);
  }, [data, form]);

  const save = useMutation({
    mutationFn: async (f: SiteSettings) => unwrap(await updateSiteSettings(f)),
    onSuccess: () => {
      toast.success("Settings saved");
      qc.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  return { form, setForm, isLoading, save };
}

export function BannerPanel() {
  const { form, setForm, isLoading, save } = useSettingsForm();
  if (isLoading || !form) return <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="max-w-xl">
      <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Homepage banner</h2>
      <p className="mb-5 text-sm text-muted-foreground">Update the main hero text shown at the top of the homepage.</p>
      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <Label htmlFor="b-promo">Promo line (small, above headline)</Label>
          <Input id="b-promo" value={form.bannerPromo} maxLength={120} onChange={(e) => setForm({ ...form, bannerPromo: e.target.value })} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="b-head">Headline</Label>
          <Input id="b-head" value={form.bannerHeadline} maxLength={120} onChange={(e) => setForm({ ...form, bannerHeadline: e.target.value })} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="b-sub">Subheading</Label>
          <Textarea id="b-sub" value={form.bannerSubheading} rows={2} maxLength={240} onChange={(e) => setForm({ ...form, bannerSubheading: e.target.value })} className="mt-1.5" />
        </div>
        <Button onClick={() => save.mutate(form)} disabled={save.isPending}><Save className="h-4 w-4" /> {save.isPending ? "Saving…" : "Save banner"}</Button>
      </div>
    </div>
  );
}

function PasswordInput({ id, autoComplete, value, minLength, onChange }: { id: string; autoComplete: string; value: string; minLength?: number; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative mt-1.5">
      <Input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} value={value} minLength={minLength} maxLength={200} required onChange={(e) => onChange(e.target.value)} className="pr-11" />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

export function PasswordPanel() {
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const change = useMutation({
    mutationFn: async (f: typeof EMPTY_PASSWORDS) =>
      unwrap(await changePassword({ currentPassword: f.current, newPassword: f.next })),
    onSuccess: () => {
      toast.success("Password changed");
      setForm(EMPTY_PASSWORDS);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not change your password"),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.next.length < 10) return toast.error("Please use a password of at least 10 characters");
    if (form.next !== form.confirm) return toast.error("The new passwords don't match");
    change.mutate(form);
  };

  return (
    <div className="max-w-xl">
      <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Change password</h2>
      <p className="mb-5 text-sm text-muted-foreground">Enter your current password, then choose a new one of at least 10 characters.</p>
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <Label htmlFor="pw-current">Current password</Label>
          <PasswordInput id="pw-current" autoComplete="current-password" value={form.current} onChange={(v) => setForm({ ...form, current: v })} />
        </div>
        <div>
          <Label htmlFor="pw-new">New password</Label>
          <PasswordInput id="pw-new" autoComplete="new-password" value={form.next} minLength={10} onChange={(v) => setForm({ ...form, next: v })} />
        </div>
        <div>
          <Label htmlFor="pw-confirm">Confirm new password</Label>
          <PasswordInput id="pw-confirm" autoComplete="new-password" value={form.confirm} onChange={(v) => setForm({ ...form, confirm: v })} />
        </div>
        <Button type="submit" disabled={change.isPending}><KeyRound className="h-4 w-4" /> {change.isPending ? "Changing…" : "Change password"}</Button>
      </form>
    </div>
  );
}

export function BusinessPanel() {
  const { form, setForm, isLoading, save } = useSettingsForm();
  if (isLoading || !form) return <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="max-w-xl">
      <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Business settings</h2>
      <p className="mb-5 text-sm text-muted-foreground">These drive the WhatsApp links, call button, email and address across the site.</p>
      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <Label htmlFor="s-wa">WhatsApp number (international, e.g. 2347034501419)</Label>
          <Input id="s-wa" value={form.whatsappNumber} maxLength={20} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="s-email">Contact email</Label>
          <Input id="s-email" type="email" value={form.contactEmail} maxLength={255} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="s-addr">Business address</Label>
          <Textarea id="s-addr" value={form.businessAddress} rows={2} maxLength={300} onChange={(e) => setForm({ ...form, businessAddress: e.target.value })} className="mt-1.5" />
        </div>
        <Button onClick={() => save.mutate(form)} disabled={save.isPending}><Save className="h-4 w-4" /> {save.isPending ? "Saving…" : "Save settings"}</Button>
      </div>
    </div>
  );
}
