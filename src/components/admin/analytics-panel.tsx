"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Loader2, RefreshCw, TrendingDown, TrendingUp, Users, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Thumb } from "@/components/admin/list-helpers";
import { getAdminAnalytics } from "@/actions/analytics";
import { unwrap } from "@/lib/action-result";
import { formatNaira, quantityLabel } from "@/lib/price";
import { cn } from "@/lib/utils";
import type { AnalyticsRange, ProductSalesStat } from "@/lib/types";

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

/** Shop analytics from paid orders and the site's own bot-filtered visit counts. */
export function AnalyticsPanel() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin-analytics", range],
    queryFn: async () => unwrap(await getAdminAnalytics({ range })),
  });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">Analytics</h2>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} /> Refresh
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Analytics period">
        {RANGES.map((r) => (
          <button
            key={r.value}
            role="tab"
            aria-selected={range === r.value}
            onClick={() => setRange(r.value)}
            className={cn(
              "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors",
              range === r.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {isLoading || !data ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatTile label="Unique visitors" value={data.visitors.unique} hint="Different people, bots removed" />
            <StatTile label="Visits" value={data.visitors.visits} hint="Each visitor counted once a day" />
            <StatTile label="Visitors today" value={data.visitors.today} hint="Lagos time" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card icon={<TrendingUp className="h-4 w-4" />} title="Most shopped products" empty="No paid orders in this period.">
              {data.mostShopped.map((p) => <SalesRow key={p.productId} p={p} />)}
            </Card>

            <Card icon={<TrendingDown className="h-4 w-4" />} title="Least shopped products" empty="No products on sale.">
              {data.leastShopped.map((p) => <SalesRow key={p.productId} p={p} />)}
            </Card>

            <Card icon={<Eye className="h-4 w-4" />} title="Popular products" subtitle="Most viewed product pages" empty="No product views in this period.">
              {data.popular.map((p) => (
                <Row key={p.productId} imageUrl={p.imageUrl} title={p.name} detail={`${p.views} view${p.views === 1 ? "" : "s"}`} />
              ))}
            </Card>

            <Card icon={<Crown className="h-4 w-4" />} title="Top customers" subtitle="By amount spent" empty="No paid orders in this period.">
              {data.topCustomers.map((c) => (
                <Row
                  key={c.email}
                  icon={<Users className="h-4 w-4 text-muted-foreground" />}
                  title={c.name}
                  subtitle={`${c.email} · ${c.phone}`}
                  detail={formatNaira(c.spent)}
                  detailSub={`${c.orders} order${c.orders === 1 ? "" : "s"}`}
                />
              ))}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function StatTile({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-serif text-3xl font-bold text-foreground">{value.toLocaleString("en-NG")}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Card({
  icon, title, subtitle, empty, children,
}: { icon: ReactNode; title: string; subtitle?: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="border-b border-border px-4 py-3">
        <h3 className="flex items-center gap-2 font-semibold text-foreground">{icon} {title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </header>
      {children.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y divide-border">{children}</ul>
      )}
    </section>
  );
}

function SalesRow({ p }: { p: ProductSalesStat }) {
  return (
    <Row
      imageUrl={p.imageUrl}
      title={p.name}
      subtitle={p.unitsSold ? `${p.orders} order${p.orders === 1 ? "" : "s"}` : "Not sold yet"}
      detail={quantityLabel(p.unitsSold, p.unit)}
      detailSub={p.revenue ? formatNaira(p.revenue) : undefined}
    />
  );
}

function Row({
  imageUrl, icon, title, subtitle, detail, detailSub,
}: {
  imageUrl?: string | null;
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  detail: string;
  detailSub?: string;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      {icon ?? <Thumb src={imageUrl} className="h-12 w-10" />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-foreground">{detail}</p>
        {detailSub && <p className="text-xs text-muted-foreground">{detailSub}</p>}
      </div>
    </li>
  );
}
