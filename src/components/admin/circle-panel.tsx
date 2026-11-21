"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, Loader2, Download, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCircleSubscribers, deleteCircleSubscriber } from "@/actions/circle";
import { unwrap } from "@/lib/action-result";

function isEmail(contact: string) {
  return contact.includes("@");
}

function csvCell(v: string) {
  let value = v ?? "";
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  return `"${value.replace(/"/g, '""')}"`;
}

export function CirclePanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-circle-subscribers"],
    queryFn: async () => unwrap(await getCircleSubscribers()),
  });
  const subscribers = data?.subscribers ?? [];


  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-circle-subscribers"] });

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteCircleSubscriber({ id })),
    onSuccess: () => { toast.success("Subscriber removed"); invalidate(); },
    onError: () => toast.error("Could not remove subscriber"),
  });

  function exportCsv() {
    const header = ["Contact", "Type", "Source", "Joined"];
    const rows = subscribers.map((s) => [
      s.contact,
      isEmail(s.contact) ? "Email" : "WhatsApp",
      s.source,
      new Date(s.createdAt).toLocaleString(),
    ].map(csvCell).join(","));
    const csv = [header.map(csvCell).join(","), ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sbm-circle-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const emailCount = subscribers.filter((s) => isEmail(s.contact)).length;
  const whatsappCount = subscribers.length - emailCount;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">SBM Circle subscribers</h2>
        <Button variant="outline" onClick={exportCsv} disabled={subscribers.length === 0}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : subscribers.length > 0 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-2xl font-bold text-foreground">{subscribers.length}</p>
              <p className="text-xs text-muted-foreground">Total subscribers</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-2xl font-bold text-foreground">{emailCount}</p>
              <p className="text-xs text-muted-foreground">Emails</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-2xl font-bold text-foreground">{whatsappCount}</p>
              <p className="text-xs text-muted-foreground">WhatsApp numbers</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <ul className="divide-y divide-border">
              {subscribers.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-4 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">{s.contact}</p>
                    <p className="text-sm text-muted-foreground">
                      {isEmail(s.contact) ? "Email" : "WhatsApp"} · {s.source} · {new Date(s.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove.mutate(s.id)}
                    aria-label="Delete subscriber"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="py-12 text-center text-muted-foreground">No SBM Circle subscribers yet.</p>
      )}
    </div>
  );
}
