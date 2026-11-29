"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, Loader2, MapPin, Phone, Mail, RefreshCw, Search, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PAGE_SIZE, Pager } from "@/components/admin/list-helpers";
import { getAdminOrders, updateOrderFulfillment } from "@/actions/orders";
import { unwrap } from "@/lib/action-result";
import { formatNaira, quantityLabel } from "@/lib/price";
import { cn } from "@/lib/utils";
import type { AdminOrder, FulfillmentStatus } from "@/lib/types";

type Filter = "all" | FulfillmentStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "fulfilled", label: "Fulfilled" },
  { value: "returned", label: "Returned" },
];

const FULFILLMENT_LABEL: Record<FulfillmentStatus, string> = {
  pending: "Pending",
  fulfilled: "Fulfilled",
  returned: "Returned",
};

const STATUS_STYLE: Record<FulfillmentStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  fulfilled: "bg-emerald-100 text-emerald-800",
  returned: "bg-red-100 text-red-700",
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Paid orders from online checkout, newest first. Pending ones are still to be delivered. */
export function OrdersPanel() {
  const [filter, setFilter] = useState<Filter>("pending");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Search the server once typing pauses, starting again from page 1.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [filter, query]);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin-orders", filter, query, page],
    queryFn: async () => unwrap(await getAdminOrders({ fulfillment: filter, search: query, page, pageSize: PAGE_SIZE })),
    placeholderData: keepPreviousData,
  });
  const orders = data?.orders ?? [];
  const pager = {
    page: data?.page ?? 1,
    pages: data?.pages ?? 1,
    setPage,
    start: ((data?.page ?? 1) - 1) * PAGE_SIZE,
    total: data?.total ?? 0,
    pageSize: PAGE_SIZE,
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">Orders</h2>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} /> Refresh
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors",
              filter === f.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by customer, email, phone, reference or product"
          aria-label="Search orders"
          className="h-11 pl-9"
        />
      </div>

      {isLoading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            {query ? "No orders match your search." : filter === "all" ? "No paid orders yet." : `No ${filter} orders.`}
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {orders.map((o) => <OrderRow key={o.id} order={o} />)}
          </ul>
          <Pager {...pager} />
        </>
      )}
    </div>
  );
}

function OrderRow({ order: o }: { order: AdminOrder }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const itemCount = o.items.reduce((n, i) => n + i.quantity, 0);

  const setFulfillment = useMutation({
    mutationFn: async (fulfillment: FulfillmentStatus) => unwrap(await updateOrderFulfillment({ id: o.id, fulfillment })),
    onSuccess: (_, fulfillment) => {
      toast.success(`Order marked ${FULFILLMENT_LABEL[fulfillment].toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update order"),
  });

  return (
    <li className="overflow-hidden rounded-xl border border-border bg-card">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-muted/40"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground">{o.customer.name}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLE[o.fulfillment])}>
              {FULFILLMENT_LABEL[o.fulfillment]}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {o.reference} · {itemCount} item{itemCount === 1 ? "" : "s"} ·{" "}
            {o.paidAt ? `Paid ${dateTime(o.paidAt)}` : `Placed ${dateTime(o.createdAt)}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-bold text-foreground">{formatNaira(o.total)}</span>
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
        </div>
      </button>

      {open && (
        <div className="space-y-4 border-t border-border p-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span id={`fulfillment-${o.id}`} className="font-medium text-foreground">Status</span>
            <Select
              value={o.fulfillment}
              onValueChange={(v) => setFulfillment.mutate(v as FulfillmentStatus)}
              disabled={setFulfillment.isPending}
            >
              <SelectTrigger className="h-11 w-40" aria-labelledby={`fulfillment-${o.id}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(FULFILLMENT_LABEL) as FulfillmentStatus[]).map((f) => (
                  <SelectItem key={f} value={f}>{FULFILLMENT_LABEL[f]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {setFulfillment.isPending && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <a href={`tel:${o.customer.phone}`} className="flex items-center gap-2 text-foreground hover:text-primary">
              <Phone className="h-4 w-4 text-muted-foreground" /> {o.customer.phone}
            </a>
            <a href={`mailto:${o.customer.email}`} className="flex min-w-0 items-center gap-2 text-foreground hover:text-primary">
              <Mail className="h-4 w-4 shrink-0 text-muted-foreground" /> <span className="truncate">{o.customer.email}</span>
            </a>
            <p className="flex items-start gap-2 text-foreground sm:col-span-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /> {o.customer.address}
            </p>
            {o.customer.note && (
              <p className="rounded-lg bg-muted px-3 py-2 text-foreground sm:col-span-2">
                <span className="font-medium">Note: </span>{o.customer.note}
              </p>
            )}
          </div>

          <ul className="divide-y divide-border rounded-lg border border-border">
            {o.items.map((i, idx) => (
              <li key={idx} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{i.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {quantityLabel(i.quantity, i.unit)} × {formatNaira(i.unitPrice)}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-foreground">{formatNaira(i.lineTotal)}</span>
              </li>
            ))}
            {o.delivery && (
              <li className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">Delivery</p>
                  <p className="truncate text-xs text-muted-foreground">{o.delivery.title}</p>
                </div>
                <span className="shrink-0 font-medium text-foreground">{o.delivery.fee ? formatNaira(o.delivery.fee) : "Free"}</span>
              </li>
            )}
            <li className="flex items-center justify-between px-3 py-2 font-bold text-foreground">
              <span>Total</span>
              <span>{formatNaira(o.total)}</span>
            </li>
          </ul>

          {o.paymentChannel && (
            <p className="text-xs text-muted-foreground">Paid by {o.paymentChannel.replace(/_/g, " ")} via Paystack</p>
          )}
        </div>
      )}
    </li>
  );
}
