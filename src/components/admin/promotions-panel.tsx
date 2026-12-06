"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { BadgePercent, Eraser, Info, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { NairaInput } from "@/components/naira-input";
import { Pager, Thumb, usePaged } from "@/components/admin/list-helpers";
import {
  createPromotion, deletePromotion, getAdminPromotions, setPromotionActive, updatePromotion,
} from "@/actions/promotions";
import { clearDiscounts, getAdminProducts } from "@/actions/products";
import { categoriesQuery } from "@/lib/queries";
import { unwrap } from "@/lib/action-result";
import {
  STATUS_LABELS,
  discountLabel,
  type AdminPromotion,
  type DiscountType,
  type PromotionScope,
  type PromotionStatus,
} from "@/lib/promotions";
import { cn } from "@/lib/utils";

type Filter = "all" | PromotionStatus;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "scheduled", label: "Scheduled" },
  { value: "inactive", label: "Inactive" },
  { value: "expired", label: "Expired" },
];

const STATUS_STYLES: Record<PromotionStatus, string> = {
  active: "bg-emerald-100 text-emerald-800",
  scheduled: "bg-amber-100 text-amber-800",
  inactive: "bg-muted text-muted-foreground",
  expired: "bg-destructive/10 text-destructive",
};

type FormState = {
  id?: string;
  name: string;
  type: DiscountType;
  value: number | null;
  scope: PromotionScope;
  categories: string[];
  productIds: string[];
  /** datetime-local strings ("2026-12-24T09:00"); "" = no date. */
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

const EMPTY: FormState = {
  name: "", type: "percent", value: null, scope: "all", categories: [], productIds: [],
  startsAt: "", endsAt: "", isActive: true,
};

const toLocalInput = (iso: string | null) => (iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : "");
const fromLocalInput = (local: string) => (local ? new Date(local).toISOString() : null);
const showDate = (iso: string) => format(new Date(iso), "d MMM yyyy, h:mm a");

function validity(p: AdminPromotion): string {
  if (p.startsAt && p.endsAt) return `${showDate(p.startsAt)} – ${showDate(p.endsAt)}`;
  if (p.startsAt) return `From ${showDate(p.startsAt)}, no end date`;
  if (p.endsAt) return `Until ${showDate(p.endsAt)}`;
  return "No end date";
}

function appliesTo(p: AdminPromotion): string {
  if (p.scope === "all") return "All products";
  if (p.scope === "categories") return p.categories.join(", ");
  return `${p.productIds.length} product${p.productIds.length === 1 ? "" : "s"}`;
}

/** Automatic discounts: a percent or naira off each unit, on everything, some categories or chosen products. */
export function PromotionsPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-promotions"],
    queryFn: async () => unwrap(await getAdminPromotions()),
  });
  const { data: productData } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => unwrap(await getAdminProducts()),
  });
  const { data: categoryData } = useQuery(categoriesQuery);

  const promotions = useMemo(() => data?.promotions ?? [], [data]);
  const products = productData?.products ?? [];
  const categoryNames = (categoryData?.categories ?? []).map((c) => c.name);
  // In the admin list a product's `discount` is only ever the older per-product "% off".
  const legacyCount = products.filter((p) => p.discount).length;

  const [filter, setFilter] = useState<Filter>("all");
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: promotions.length, active: 0, scheduled: 0, inactive: 0, expired: 0 };
    for (const p of promotions) c[p.status] += 1;
    return c;
  }, [promotions]);
  const filtered = filter === "all" ? promotions : promotions.filter((p) => p.status === filter);
  const paged = usePaged(filtered, filter);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [productSearch, setProductSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminPromotion | null>(null);

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["admin-promotions"] });
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["public-products"] });
    qc.invalidateQueries({ queryKey: ["featured-products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
    qc.invalidateQueries({ queryKey: ["product-recommendations"] });
  }

  function openAdd() {
    setForm(EMPTY);
    setProductSearch("");
    setOpen(true);
  }

  function openEdit(p: AdminPromotion) {
    setForm({
      id: p.id, name: p.name, type: p.type, value: p.value, scope: p.scope,
      categories: p.categories, productIds: p.productIds,
      startsAt: toLocalInput(p.startsAt), endsAt: toLocalInput(p.endsAt), isActive: p.isActive,
    });
    setProductSearch("");
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = {
        name: f.name, type: f.type, value: f.value, scope: f.scope,
        categories: f.categories, productIds: f.productIds,
        startsAt: fromLocalInput(f.startsAt), endsAt: fromLocalInput(f.endsAt), isActive: f.isActive,
      };
      return unwrap(f.id ? await updatePromotion({ ...payload, id: f.id }) : await createPromotion(payload));
    },
    onSuccess: () => {
      toast.success(form.id ? "Discount updated" : "Discount created");
      setOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save discount"),
  });

  const toggle = useMutation({
    mutationFn: async (v: { id: string; isActive: boolean }) => unwrap(await setPromotionActive(v)),
    onSuccess: (_, v) => { toast.success(v.isActive ? "Discount switched on" : "Discount switched off"); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update discount"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deletePromotion({ id })),
    onSuccess: () => { toast.success("Discount deleted"); setDeleteTarget(null); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete discount"),
  });

  const clearLegacy = useMutation({
    mutationFn: async () => unwrap(await clearDiscounts({ category: "All" })),
    onSuccess: () => { toast.success("Old discounts removed"); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not remove old discounts"),
  });

  const toggleIn = (list: string[], item: string, on: boolean) =>
    on ? [...new Set([...list, item])] : list.filter((x) => x !== item);

  const search = productSearch.trim().toLowerCase();
  const pickable = products.filter(
    (p) => p.price !== null && (!search || p.name.toLowerCase().includes(search) || p.category.toLowerCase().includes(search)),
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <h2 className="font-serif text-xl font-bold text-foreground">Promotions & discounts</h2>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label="How discounts work">
                <Info className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 text-sm text-muted-foreground">
              Take a percentage or a fixed amount off everything, some categories or chosen products. A discount is live
              while it&apos;s switched on and within its dates; the shop shows the new price with the old one struck through,
              and checkout charges the discounted price. If two discounts cover the same product, the bigger saving wins.
            </PopoverContent>
          </Popover>
        </div>
        <Button onClick={openAdd}><Plus className="h-4 w-4" /> New discount</Button>
      </div>

      {legacyCount > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <span>
            {legacyCount} product{legacyCount === 1 ? " still has" : "s still have"} a percentage discount from the old
            discount tool. They stay discounted until removed.
          </span>
          <Button variant="outline" size="sm" className="min-h-11 sm:min-h-9" onClick={() => clearLegacy.mutate()} disabled={clearLegacy.isPending}>
            <Eraser className="h-4 w-4" /> {clearLegacy.isPending ? "Removing…" : "Remove old discounts"}
          </Button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter discounts">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors sm:min-h-9",
              filter === f.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground/75 hover:border-primary/40 hover:text-primary",
            )}
          >
            {f.label} <span className="opacity-70">({counts[f.value]})</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <BadgePercent className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            {promotions.length === 0 ? "No discounts yet." : `No ${STATUS_LABELS[filter as PromotionStatus].toLowerCase()} discounts.`}
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {paged.items.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-foreground">{p.name}</p>
                    <span className={cn("rounded px-2 py-0.5 text-[10px] font-semibold uppercase", STATUS_STYLES[p.status])}>
                      {STATUS_LABELS[p.status]}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold text-destructive">{discountLabel(p)}</span>
                    {p.type === "fixed" && " each unit"} · {appliesTo(p)}
                  </p>
                  <p className="text-xs text-muted-foreground">{validity(p)}</p>
                </div>
                <div className="flex items-center gap-3 border-t border-border pt-3 md:shrink-0 md:border-0 md:pt-0">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch
                      checked={p.isActive}
                      disabled={p.status === "expired" || toggle.isPending}
                      onCheckedChange={(v) => toggle.mutate({ id: p.id, isActive: v })}
                      aria-label={`Switch ${p.name} ${p.isActive ? "off" : "on"}`}
                    /> On
                  </label>
                  <div className="ml-auto flex items-center md:ml-0">
                    <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setDeleteTarget(p)} aria-label={`Delete ${p.name}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pager {...paged} />
        </>
      )}

      {/* Create / edit */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{form.id ? "Edit discount" : "New discount"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="promo-name">Name</Label>
              <Input id="promo-name" value={form.name} maxLength={80} placeholder="Christmas sale"
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Discount type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as DiscountType, value: null }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">Percentage off</SelectItem>
                    <SelectItem value="fixed">Fixed amount off</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="promo-value">{form.type === "percent" ? "Percent off (1–99)" : "Amount off each unit"}</Label>
                {form.type === "percent" ? (
                  <Input id="promo-value" type="number" inputMode="numeric" min={1} max={99} step={1} placeholder="20"
                    value={form.value ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, value: e.target.value === "" ? null : Math.floor(Number(e.target.value)) }))}
                    className="mt-1.5" />
                ) : (
                  <NairaInput id="promo-value" value={form.value} placeholder="₦500"
                    onValueChange={(value) => setForm((f) => ({ ...f, value }))} className="mt-1.5" />
                )}
              </div>
            </div>
            {form.type === "fixed" && (
              <p className="-mt-2 text-xs text-muted-foreground">
                Taken off the price of one unit (e.g. per yard). Products priced at or below this amount aren&apos;t discounted.
              </p>
            )}

            <div>
              <Label>Applies to</Label>
              <Select value={form.scope} onValueChange={(v) => setForm((f) => ({ ...f, scope: v as PromotionScope }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All products</SelectItem>
                  <SelectItem value="categories">Chosen categories</SelectItem>
                  <SelectItem value="products">Chosen products</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {form.scope === "categories" && (
              <fieldset className="rounded-lg border border-border p-3">
                <legend className="px-1 text-xs text-muted-foreground">Categories (subcategories are included)</legend>
                <div className="grid gap-1 sm:grid-cols-2">
                  {categoryNames.map((c) => (
                    <label key={c} className="flex min-h-11 items-center gap-2.5 rounded-md px-2 text-sm hover:bg-muted sm:min-h-9">
                      <Checkbox
                        checked={form.categories.includes(c)}
                        onCheckedChange={(v) => setForm((f) => ({ ...f, categories: toggleIn(f.categories, c, v === true) }))}
                      />
                      {c}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {form.scope === "products" && (
              <fieldset className="rounded-lg border border-border p-3">
                <legend className="px-1 text-xs text-muted-foreground">
                  Products ({form.productIds.length} chosen)
                </legend>
                <div className="relative mb-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="search" value={productSearch} onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products" aria-label="Search products" className="h-11 pl-9" />
                </div>
                <div className="max-h-64 space-y-1 overflow-y-auto">
                  {pickable.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No products match.</p>
                  ) : pickable.map((p) => (
                    <label key={p.id} className="flex min-h-11 items-center gap-3 rounded-md px-2 py-1 text-sm hover:bg-muted">
                      <Checkbox
                        checked={form.productIds.includes(p.id)}
                        onCheckedChange={(v) => setForm((f) => ({ ...f, productIds: toggleIn(f.productIds, p.id, v === true) }))}
                      />
                      <Thumb src={p.imageUrl} className="h-10 w-9" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{p.name}</span>
                        <span className="block text-xs text-muted-foreground">{p.category}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="promo-start">Starts (optional)</Label>
                <Input id="promo-start" type="datetime-local" value={form.startsAt}
                  onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="promo-end">Ends (optional)</Label>
                <Input id="promo-end" type="datetime-local" value={form.endsAt} min={form.startsAt || undefined}
                  onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))} className="mt-1.5" />
              </div>
            </div>
            <p className="-mt-2 text-xs text-muted-foreground">No start date means it starts now; no end date means it runs until you switch it off.</p>

            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))} /> Switched on
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(form)} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save discount"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this discount?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteTarget?.name}&quot; will be removed and its products go back to full price. To pause it instead, switch it off.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); if (deleteTarget) remove.mutate(deleteTarget.id); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {remove.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
