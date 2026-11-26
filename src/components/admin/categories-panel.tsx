"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, ArrowUp, ArrowDown, Check, Pencil, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createCategory, updateCategory, deleteCategory, reorderCategories,
} from "@/actions/categories";
import { categoriesQuery } from "@/lib/queries";
import { unwrap } from "@/lib/action-result";
import { Pager, usePaged } from "@/components/admin/list-helpers";

export function CategoriesPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(categoriesQuery);
  const categories = data?.categories ?? [];
  const paged = usePaged(categories);

  const [newName, setNewName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["public-products"] });
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["category-showcase"] });
  }

  const create = useMutation({
    mutationFn: async (name: string) => unwrap(await createCategory({ name })),
    onSuccess: () => { toast.success("Category added"); setNewName(""); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add category"),
  });
  const rename = useMutation({
    mutationFn: async (v: { id: string; name: string }) => unwrap(await updateCategory(v)),
    onSuccess: () => { toast.success("Category updated"); setEditId(null); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteCategory({ id })),
    onSuccess: () => { toast.success("Category deleted"); invalidate(); },
    onError: () => toast.error("Could not delete category"),
  });
  const reorder = useMutation({
    mutationFn: async (orderedIds: string[]) => unwrap(await reorderCategories({ orderedIds })),
    onSuccess: () => invalidate(),
    onError: () => toast.error("Could not reorder"),
  });

  function move(index: number, dir: -1 | 1) {
    const next = [...categories];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    reorder.mutate(next.map((c) => c.id));
  }

  return (
    <div>
      <h2 className="mb-5 font-serif text-xl font-bold text-foreground">Categories</h2>

      <div className="mb-5 flex gap-2">
        <Input
          placeholder="New category name"
          value={newName}
          maxLength={60}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && newName.trim()) create.mutate(newName.trim()); }}
        />
        <Button onClick={() => newName.trim() && create.mutate(newName.trim())} disabled={create.isPending}>
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>

      {isLoading ? (
        <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <>
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {paged.items.map((c, idx) => {
            const i = paged.start + idx; // position in the full list, for reordering
            return (
            <li key={c.id} className="flex items-center gap-3 p-3">
              <div className="flex flex-col">
                <button className="text-muted-foreground hover:text-primary disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                <button className="text-muted-foreground hover:text-primary disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === categories.length - 1} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
              </div>
              {editId === c.id ? (
                <>
                  <Input value={editName} maxLength={60} onChange={(e) => setEditName(e.target.value)} className="flex-1" />
                  <Button size="icon" variant="ghost" onClick={() => rename.mutate({ id: c.id, name: editName.trim() })} aria-label="Save"><Check className="h-4 w-4 text-primary" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => setEditId(null)} aria-label="Cancel"><X className="h-4 w-4" /></Button>
                </>
              ) : (
                <>
                  <span className="flex-1 font-medium text-foreground">{c.name}</span>
                  <Button size="icon" variant="ghost" onClick={() => { setEditId(c.id); setEditName(c.name); }} aria-label="Rename"><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove.mutate(c.id)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </>
              )}
            </li>
            );
          })}
          {categories.length === 0 && <li className="p-6 text-center text-muted-foreground">No categories yet.</li>}
        </ul>
        <Pager {...paged} />
        </>
      )}
    </div>
  );
}
