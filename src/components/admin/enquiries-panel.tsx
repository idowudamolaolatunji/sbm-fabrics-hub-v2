"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, Loader2, Download, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  getContactMessages, deleteContactMessage, updateEnquiryStatus, updateEnquiryNotes,
} from "@/actions/products";
import { unwrap } from "@/lib/action-result";
import type { ContactMessage } from "@/lib/types";

const STATUS_LABEL: Record<ContactMessage["status"], string> = {
  new: "New", replied: "Replied", closed: "Closed",
};
const STATUS_CLASS: Record<ContactMessage["status"], string> = {
  new: "bg-accent/15 text-accent",
  replied: "bg-primary/15 text-primary",
  closed: "bg-muted text-muted-foreground",
};

function csvCell(v: string) {
  let value = v ?? "";
  // Prevent CSV formula injection: neutralize cells starting with a formula trigger.
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  return `"${value.replace(/"/g, '""')}"`;
}

export function EnquiriesPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => unwrap(await getContactMessages()),
  });
  const messages = data?.messages ?? [];


  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-messages"] });

  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: ContactMessage["status"] }) => unwrap(await updateEnquiryStatus(v)),
    onSuccess: () => { toast.success("Status updated"); invalidate(); },
    onError: () => toast.error("Could not update status"),
  });
  const saveNotes = useMutation({
    mutationFn: async (v: { id: string; notes: string }) => unwrap(await updateEnquiryNotes(v)),
    onSuccess: () => { toast.success("Notes saved"); invalidate(); },
    onError: () => toast.error("Could not save notes"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteContactMessage({ id })),
    onSuccess: () => { toast.success("Enquiry removed"); invalidate(); },
    onError: () => toast.error("Could not remove enquiry"),
  });

  function exportCsv() {
    const header = ["Name", "Email", "Message", "Status", "Private notes", "Received"];
    const rows = messages.map((m) => [
      m.name, m.email, m.message, STATUS_LABEL[m.status], m.adminNotes, new Date(m.createdAt).toLocaleString(),
    ].map(csvCell).join(","));
    const csv = [header.map(csvCell).join(","), ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">Contact enquiries</h2>
        <Button variant="outline" onClick={exportCsv} disabled={messages.length === 0}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : messages.length > 0 ? (
        <div className="space-y-3">
          {messages.map((m) => <EnquiryCard key={m.id} m={m} setStatus={setStatus.mutate} saveNotes={saveNotes.mutate} onDelete={() => remove.mutate(m.id)} />)}
        </div>
      ) : (
        <p className="py-12 text-center text-muted-foreground">No enquiries yet.</p>
      )}
    </div>
  );
}

function EnquiryCard({
  m, setStatus, saveNotes, onDelete,
}: {
  m: ContactMessage;
  setStatus: (v: { id: string; status: ContactMessage["status"] }) => void;
  saveNotes: (v: { id: string; notes: string }) => void;
  onDelete: () => void;
}) {
  const [notes, setNotes] = useState(m.adminNotes);
  const dirty = notes !== m.adminNotes;

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-foreground">{m.name}</p>
          <a href={`mailto:${m.email}`} className="text-sm text-primary hover:underline">{m.email}</a>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${STATUS_CLASS[m.status]}`}>{STATUS_LABEL[m.status]}</span>
          <Select value={m.status} onValueChange={(v) => setStatus({ id: m.id, status: v as ContactMessage["status"] })}>
            <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="replied">Replied</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete enquiry"><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm text-foreground/90">{m.message}</p>
      <p className="mt-3 text-xs text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</p>

      <div className="mt-3 border-t border-border pt-3">
        <label className="text-xs font-semibold text-muted-foreground">Private notes (not visible to customer)</label>
        <Textarea value={notes} rows={2} maxLength={2000} placeholder="Quoted price, follow-up reminders…"
          onChange={(e) => setNotes(e.target.value)} className="mt-1.5" />
        {dirty && (
          <Button size="sm" variant="outline" className="mt-2" onClick={() => saveNotes({ id: m.id, notes })}>
            <Save className="h-3.5 w-3.5" /> Save notes
          </Button>
        )}
      </div>
    </div>
  );
}
