"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  getAdminTestimonials, createTestimonial, updateTestimonial, deleteTestimonial,
} from "@/actions/testimonials";
import { unwrap } from "@/lib/action-result";

type FormState = {
  id?: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  isPublished: boolean;
};
const EMPTY: FormState = { name: "", role: "", quote: "", rating: 5, isPublished: true };

export function TestimonialsPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async () => unwrap(await getAdminTestimonials()),
  });
  const items = data?.testimonials ?? [];


  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    qc.invalidateQueries({ queryKey: ["published-testimonials"] });
  }

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = { name: f.name, role: f.role, quote: f.quote, rating: f.rating, isPublished: f.isPublished };
      return unwrap(f.id ? await updateTestimonial({ ...payload, id: f.id }) : await createTestimonial(payload));
    },
    onSuccess: () => { toast.success(form.id ? "Review updated" : "Review added"); setOpen(false); setForm(EMPTY); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save review"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteTestimonial({ id })),
    onSuccess: () => { toast.success("Review deleted"); invalidate(); },
    onError: () => toast.error("Could not delete"),
  });

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">Testimonials</h2>
        <Button onClick={() => { setForm(EMPTY); setOpen(true); }}><Plus className="h-4 w-4" /> Add review</Button>
      </div>

      {isLoading ? (
        <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-3">
          {items.map((t) => (
            <div key={t.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-1 flex gap-0.5 text-accent">
                    {Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
                  </div>
                  <p className="text-sm text-foreground/90">"{t.quote}"</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">{t.name} <span className="font-normal text-muted-foreground">{t.role}</span></p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!t.isPublished && <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">Hidden</span>}
                  <Button size="icon" variant="ghost" onClick={() => { setForm({ id: t.id, name: t.name, role: t.role, quote: t.quote, rating: t.rating, isPublished: t.isPublished }); setOpen(true); }} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove.mutate(t.id)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
            </div>
          ))}
          {items.length === 0 && <p className="py-12 text-center text-muted-foreground">No testimonials yet.</p>}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-serif">{form.id ? "Edit review" : "Add review"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="t-name">Customer name</Label>
                <Input id="t-name" value={form.name} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="t-role">Role / location</Label>
                <Input id="t-role" value={form.role} maxLength={100} placeholder="Wedding, Lagos" onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className="mt-1.5" />
              </div>
            </div>
            <div>
              <Label htmlFor="t-quote">Review</Label>
              <Textarea id="t-quote" value={form.quote} rows={4} maxLength={600} onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))} className="mt-1.5" />
            </div>
            <div className="flex items-center gap-6">
              <div>
                <Label>Rating</Label>
                <Select value={String(form.rating)} onValueChange={(v) => setForm((f) => ({ ...f, rating: Number(v) }))}>
                  <SelectTrigger className="mt-1.5 w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[5, 4, 3, 2, 1].map((n) => <SelectItem key={n} value={String(n)}>{n} star{n > 1 ? "s" : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <Switch checked={form.isPublished} onCheckedChange={(v) => setForm((f) => ({ ...f, isPublished: v }))} /> Published
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(form)} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save review"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
