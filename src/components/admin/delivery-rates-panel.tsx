"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { NairaInput } from "@/components/naira-input";
import {
  getAdminDeliveryRates, createDeliveryRate, updateDeliveryRate, deleteDeliveryRate,
} from "@/actions/delivery";
import { unwrap } from "@/lib/action-result";
import { formatNaira } from "@/lib/price";

type FormState = { id?: string; title: string; isFree: boolean; fee: number | null; isVisible: boolean };
const EMPTY: FormState = { title: "", isFree: false, fee: null, isVisible: true };

/** Delivery options the customer must pick from at checkout; the fee is added to what they pay. */
export function DeliveryRatesPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-delivery-rates"],
    queryFn: async () => unwrap(await getAdminDeliveryRates()),
  });
  const rates = data?.rates ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["admin-delivery-rates"] });
    qc.invalidateQueries({ queryKey: ["delivery-rates"] });
  }

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = { title: f.title, fee: f.isFree ? 0 : f.fee, isVisible: f.isVisible };
      return unwrap(f.id ? await updateDeliveryRate({ ...payload, id: f.id }) : await createDeliveryRate(payload));
    },
    onSuccess: () => { toast.success(form.id ? "Delivery rate updated" : "Delivery rate added"); setOpen(false); setForm(EMPTY); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save delivery rate"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteDeliveryRate({ id })),
    onSuccess: () => { toast.success("Delivery rate deleted"); invalidate(); },
    onError: () => toast.error("Could not delete"),
  });

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">Delivery rates</h2>
        <Button onClick={() => { setForm(EMPTY); setOpen(true); }}><Plus className="h-4 w-4" /> Add rate</Button>
      </div>
      <p className="mb-5 text-sm text-muted-foreground">
        Customers must pick one of the visible rates at checkout, and its fee is added to what they pay.
      </p>

      {isLoading ? (
        <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : rates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <Truck className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No delivery rates yet. Until you add one, checkout charges no delivery.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {rates.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{r.title}</p>
                <p className="text-sm text-muted-foreground">{r.fee ? formatNaira(r.fee) : "Free delivery"}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {!r.isVisible && <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">Hidden</span>}
                <Button size="icon" variant="ghost" aria-label={`Edit ${r.title}`}
                  onClick={() => { setForm({ id: r.id, title: r.title, isFree: r.fee === 0, fee: r.fee || null, isVisible: r.isVisible }); setOpen(true); }}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label={`Delete ${r.title}`} onClick={() => remove.mutate(r.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-serif">{form.id ? "Edit delivery rate" : "Add delivery rate"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="d-title">Title</Label>
              <Input id="d-title" value={form.title} maxLength={100} placeholder="Lagos Mainland"
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="mt-1.5" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.isFree} onCheckedChange={(v) => setForm((f) => ({ ...f, isFree: v }))} /> Free delivery
            </label>
            {!form.isFree && (
              <div>
                <Label htmlFor="d-fee">Delivery fee</Label>
                <NairaInput id="d-fee" value={form.fee} placeholder="₦3,500"
                  onValueChange={(fee) => setForm((f) => ({ ...f, fee }))} className="mt-1.5" />
              </div>
            )}
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.isVisible} onCheckedChange={(v) => setForm((f) => ({ ...f, isVisible: v }))} /> Show at checkout
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(form)} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save rate"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
