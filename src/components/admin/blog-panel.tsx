"use client";

import { useMemo, useState } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { optimizeImage } from "@/lib/image-optimize";
import { uploadAdminImage } from "@/lib/upload-image";
import { unwrap } from "@/lib/action-result";
import { getAllPostsAdmin, createPost, updatePost, deletePost } from "@/actions/blog";
import type { BlogPost, BlogStatus } from "@/lib/types";

const CATEGORY_OPTIONS = [
  "Ankara",
  "Aso-ebi",
  "Men's Fabrics",
  "Silk",
  "Linen",
  "Austrian Lace",
  "Style Guides",
  "Care",
];

type FormState = {
  id?: string;
  title: string;
  slug: string;
  category: string;
  readingTime: string;
  excerpt: string;
  content: string;
  featuredImageUrl: string | null;
  imagePreview: string | null;
  seoTitle: string;
  seoDescription: string;
  status: BlogStatus;
};

function slugify(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 200);
}

const adminPostsQuery = queryOptions({
  queryKey: ["admin-blog-posts"],
  queryFn: async () => unwrap(await getAllPostsAdmin()),
});

export function BlogPanel() {
  const qc = useQueryClient();
  const posts = useQuery(adminPostsQuery);

  const empty = useMemo<FormState>(
    () => ({
      title: "", slug: "", category: CATEGORY_OPTIONS[0], readingTime: "4 min read",
      excerpt: "", content: "", featuredImageUrl: null, imagePreview: null,
      seoTitle: "", seoDescription: "", status: "draft",
    }),
    [],
  );

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(empty);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["admin-blog-posts"] });
    qc.invalidateQueries({ queryKey: ["blog", "published"] });
    qc.invalidateQueries({ queryKey: ["blog", "post"] });
  }

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = {
        title: f.title,
        slug: f.slug || slugify(f.title),
        category: f.category,
        readingTime: f.readingTime,
        excerpt: f.excerpt,
        content: f.content,
        featuredImageUrl: f.featuredImageUrl,
        seoTitle: f.seoTitle || null,
        seoDescription: f.seoDescription || null,
        status: f.status,
      };
      if (f.id) return unwrap(await updatePost({ ...payload, id: f.id }));
      return unwrap(await createPost(payload));
    },
    onSuccess: () => {
      toast.success(form.id ? "Post updated" : "Post created");
      setOpen(false); setForm(empty); invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save post"),
  });

  const del = useMutation({
    mutationFn: async (id: string) => unwrap(await deletePost({ id })),
    onSuccess: () => { toast.success("Post deleted"); setDeleteTarget(null); invalidate(); },
    onError: () => toast.error("Could not delete post"),
  });

  function openAdd() { setForm(empty); setOpen(true); }
  function openEdit(p: BlogPost) {
    setForm({
      id: p.id, title: p.title, slug: p.slug, category: p.category,
      readingTime: p.readingTime, excerpt: p.excerpt, content: p.content,
      featuredImageUrl: p.featuredImageUrl, imagePreview: p.featuredImageUrl,
      seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "",
      status: p.status,
    });
    setOpen(true);
  }

  async function handleImageUpload(file: File) {
    if (file.size > 25 * 1024 * 1024) { toast.error("Image must be under 25MB"); return; }
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
    setUploading(true);
    try {
      const { file: optimized } = await optimizeImage(file);
      const ext = optimized.name.split(".").pop()?.toLowerCase() || "webp";
      const base = (form.slug || slugify(form.title) || "post") + "-" + Date.now();
      let url: string;
      try {
        url = await uploadAdminImage(optimized, { kind: "blog", fileName: `${base}.${ext}` });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Image upload failed");
        return;
      }
      setForm((f) => ({ ...f, featuredImageUrl: url, imagePreview: url }));
      toast.success("Image ready — remember to save");
    } catch {
      toast.error("Could not process this image");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-foreground">
          Blog posts {posts.data && <span className="text-muted-foreground">({posts.data.posts.length})</span>}
        </h2>
        <Button onClick={openAdd}><Plus className="h-4 w-4" /> New post</Button>
      </div>

      {posts.isLoading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ul className="divide-y divide-border">
            {posts.data?.posts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-secondary">
                  {p.featuredImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.featuredImageUrl} alt={p.title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{p.title}</p>
                  <p className="text-sm text-muted-foreground">
                    /{p.slug} · {p.category} · {p.readingTime}
                  </p>
                </div>
                <span
                  className={
                    "rounded-full px-2.5 py-0.5 text-xs font-semibold " +
                    (p.status === "published"
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground")
                  }
                >
                  {p.status}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(p)}
                    className="text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
            {posts.data && posts.data.posts.length === 0 && (
              <li className="p-8 text-center text-sm text-muted-foreground">
                No posts yet — create your first article.
              </li>
            )}
          </ul>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{form.id ? "Edit post" : "New post"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="b-title">Title</Label>
              <Input
                id="b-title"
                value={form.title}
                maxLength={200}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({
                    ...f,
                    title,
                    slug: f.id ? f.slug : slugify(title),
                  }));
                }}
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="b-slug">Slug</Label>
                <Input
                  id="b-slug"
                  value={form.slug}
                  maxLength={200}
                  onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="b-read">Reading time</Label>
                <Input
                  id="b-read"
                  value={form.readingTime}
                  maxLength={40}
                  onChange={(e) => setForm((f) => ({ ...f, readingTime: e.target.value }))}
                  className="mt-1.5"
                  placeholder="4 min read"
                />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as BlogStatus }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="b-excerpt">Excerpt</Label>
              <Textarea
                id="b-excerpt"
                value={form.excerpt}
                maxLength={500}
                rows={2}
                onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label>Featured image</Label>
              <div className="mt-1.5 flex items-center gap-4">
                <div className="h-24 w-36 shrink-0 overflow-hidden rounded-md bg-secondary">
                  {form.imagePreview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.imagePreview} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-secondary">
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading…" : "Upload image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f); }}
                  />
                </label>
              </div>
            </div>

            <div>
              <Label htmlFor="b-content">Content (HTML)</Label>
              <Textarea
                id="b-content"
                value={form.content}
                rows={14}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                className="mt-1.5 font-mono text-xs"
                placeholder="<p>Write in HTML. Use &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;strong&gt;…</p>"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                HTML is rendered directly. Use headings, paragraphs, lists, and links.
              </p>
            </div>

            <details className="rounded-md border border-border p-3">
              <summary className="cursor-pointer text-sm font-medium">SEO overrides (optional)</summary>
              <div className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="b-seo-t">SEO title</Label>
                  <Input
                    id="b-seo-t"
                    value={form.seoTitle}
                    maxLength={200}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="b-seo-d">SEO description</Label>
                  <Textarea
                    id="b-seo-d"
                    value={form.seoDescription}
                    maxLength={400}
                    rows={2}
                    onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
              </div>
            </details>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(form)} disabled={save.isPending || uploading}>
              {save.isPending ? "Saving…" : "Save post"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.title}" will be permanently removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && del.mutate(deleteTarget.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}