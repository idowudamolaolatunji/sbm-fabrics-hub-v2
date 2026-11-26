"use client";

import { useState, useTransition } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2, LogOut, Loader2, Upload, MessageSquare, Package,
  FolderTree, Star, Megaphone, Settings, TrendingUp, Sparkles, BadgePercent, ScanSearch, Newspaper,
  Users, ShoppingBag,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { logout } from "@/actions/auth";
import { useCategoryNames } from "@/lib/use-site-data";
import { optimizeImage } from "@/lib/image-optimize";
import { uploadAdminImage } from "@/lib/upload-image";
import { unwrap } from "@/lib/action-result";
import {
  AVAILABILITY_LABELS,
  productImageAlt,
  seoImageFileName,
  type AvailabilityState,
} from "@/lib/site";
import { getAdminProducts, createProduct, updateProduct, deleteProduct } from "@/actions/products";
import type { PublicProduct, AvailabilityStatus } from "@/lib/types";
import { CategoriesPanel } from "@/components/admin/categories-panel";
import { TestimonialsPanel } from "@/components/admin/testimonials-panel";
import { EnquiriesPanel } from "@/components/admin/enquiries-panel";
import { BulkPricePanel } from "@/components/admin/bulk-price-panel";
import { PromotionsPanel } from "@/components/admin/promotions-panel";
import { AltTextPanel } from "@/components/admin/alt-text-panel";
import { BannerPanel, BusinessPanel } from "@/components/admin/settings-panels";
import { BlogPanel } from "@/components/admin/blog-panel";
import { CirclePanel } from "@/components/admin/circle-panel";
import { OrdersPanel } from "@/components/admin/orders-panel";
import { formatNaira, parsePriceText, quantityLabel, unitLabel } from "@/lib/price";

const adminProductsQuery = queryOptions({
  queryKey: ["admin-products"],
  queryFn: async () => unwrap(await getAdminProducts()),
});

const AVAILABILITY_OPTIONS: AvailabilityState[] = ["in_stock", "out_of_stock", "made_to_order"];

type FormState = {
  id?: string;
  name: string;
  category: string;
  priceText: string;
  description: string;
  imageUrl: string | null;
  imagePreview: string | null;
  availability: AvailabilityStatus;
  isFeatured: boolean;
  isVisible: boolean;
};

/** Signed in, but the account isn't an admin (same screen as the original). */
export function NotAuthorised() {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <h1 className="font-serif text-2xl font-bold text-foreground">Not authorised</h1>
      <p className="max-w-sm text-muted-foreground">
        This account doesn't have admin access to the SBM Fabrics Hub dashboard.
      </p>
      <Button variant="outline" disabled={pending} onClick={() => startTransition(() => logout())}>
        <LogOut className="h-4 w-4" /> Sign out
      </Button>
    </div>
  );
}

export function AdminDashboard() {
  const [, startTransition] = useTransition();
  return <Dashboard onSignOut={() => startTransition(() => logout())} />;
}

function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const qc = useQueryClient();
  const products = useQuery(adminProductsQuery);
  const categoryNames = useCategoryNames();

  const emptyForm = (): FormState => ({
    name: "", category: categoryNames[0] ?? "", priceText: "", description: "",
    imageUrl: null, imagePreview: null, availability: "in_stock", isFeatured: false, isVisible: true,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PublicProduct | null>(null);


  function invalidateProducts() {
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["public-products"] });
    qc.invalidateQueries({ queryKey: ["featured-products"] });
  }

  const saveMutation = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = {
        name: f.name, category: f.category, priceText: f.priceText,
        description: f.description, imageUrl: f.imageUrl,
        availability: f.availability, isFeatured: f.isFeatured, isVisible: f.isVisible,
      };
      if (f.id) return unwrap(await updateProduct({ ...payload, id: f.id }));
      return unwrap(await createProduct(payload));
    },
    onSuccess: () => {
      toast.success(form.id ? "Product updated" : "Product added");
      setDialogOpen(false);
      setForm(emptyForm());
      invalidateProducts();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save product"),
  });

  const quickUpdate = useMutation({
    mutationFn: async (p: PublicProduct) =>
      unwrap(
        await updateProduct({
          id: p.id, name: p.name, category: p.category, priceText: p.priceText,
          description: p.description, imageUrl: p.imageUrl, availability: p.availability,
          isFeatured: p.isFeatured, isVisible: p.isVisible,
        }),
      ),
    onSuccess: () => invalidateProducts(),
    onError: () => toast.error("Could not update product"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteProduct({ id })),
    onSuccess: () => { toast.success("Product deleted"); invalidateProducts(); setDeleteTarget(null); },
    onError: () => toast.error("Could not delete product"),
  });

  function openAdd() { setForm(emptyForm()); setDialogOpen(true); }
  function openEdit(p: PublicProduct) {
    setForm({
      id: p.id, name: p.name, category: p.category, priceText: p.priceText,
      description: p.description, imageUrl: p.imageUrl, imagePreview: p.imageUrl,
      availability: p.availability, isFeatured: p.isFeatured, isVisible: p.isVisible,
    });
    setDialogOpen(true);
  }

  async function handleImageUpload(file: File) {
    if (file.size > 25 * 1024 * 1024) { toast.error("Image must be under 25MB"); return; }
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
    setUploading(true);
    try {
      const { file: optimized, savedLabel } = await optimizeImage(file);
      const ext = optimized.name.split(".").pop()?.toLowerCase() || "webp";
      // SEO-friendly, lowercase, hyphenated filename derived from the product
      // name + category (+ location), e.g. "ankara-classic-rose-sky-lagos-7f3a2c.webp".
      const baseName = form.name || file.name.replace(/\.[^.]+$/, "");
      const fileName = seoImageFileName(baseName, form.category, ext);
      let url: string;
      try {
        url = await uploadAdminImage(optimized, { kind: "products", fileName });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Image upload failed");
        return;
      }
      setForm((f) => ({ ...f, imageUrl: url, imagePreview: URL.createObjectURL(optimized) }));
      toast.success(savedLabel ? `Image optimised (${savedLabel}) — remember to save` : "Image ready — remember to save");
    } catch {
      toast.error("Could not process this image");
    } finally {
      setUploading(false);
    }
  }

  const tabTrigger = "shrink-0";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="truncate font-serif text-lg font-bold text-primary">Admin Dashboard</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSignOut}><LogOut className="h-4 w-4" /> Sign out</Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Tabs defaultValue="products">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="products" className={tabTrigger}><Package className="h-4 w-4" /> Products</TabsTrigger>
            <TabsTrigger value="orders" className={tabTrigger}><ShoppingBag className="h-4 w-4" /> Orders</TabsTrigger>
            <TabsTrigger value="categories" className={tabTrigger}><FolderTree className="h-4 w-4" /> Categories</TabsTrigger>
            <TabsTrigger value="featured" className={tabTrigger}><Star className="h-4 w-4" /> Featured</TabsTrigger>
            <TabsTrigger value="pricing" className={tabTrigger}><TrendingUp className="h-4 w-4" /> Bulk pricing</TabsTrigger>
            <TabsTrigger value="promotions" className={tabTrigger}><BadgePercent className="h-4 w-4" /> Promotions</TabsTrigger>
            <TabsTrigger value="seo" className={tabTrigger}><ScanSearch className="h-4 w-4" /> Alt text</TabsTrigger>
            <TabsTrigger value="enquiries" className={tabTrigger}><MessageSquare className="h-4 w-4" /> Enquiries</TabsTrigger>
            <TabsTrigger value="testimonials" className={tabTrigger}><Sparkles className="h-4 w-4" /> Testimonials</TabsTrigger>
          <TabsTrigger value="blog" className={tabTrigger}><Newspaper className="h-4 w-4" /> Blog</TabsTrigger>
          <TabsTrigger value="circle" className={tabTrigger}><Users className="h-4 w-4" /> Circle</TabsTrigger>
          <TabsTrigger value="banner" className={tabTrigger}><Megaphone className="h-4 w-4" /> Banner</TabsTrigger>
            <TabsTrigger value="business" className={tabTrigger}><Settings className="h-4 w-4" /> Business</TabsTrigger>
          </TabsList>

          {/* Products */}
          <TabsContent value="products" className="mt-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-bold text-foreground">
                Products {products.data && <span className="text-muted-foreground">({products.data.products.length})</span>}
              </h2>
              <Button onClick={openAdd}><Plus className="h-4 w-4" /> Add product</Button>
            </div>

            {products.isLoading ? (
              <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <ul className="divide-y divide-border">
                  {products.data?.products.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
                      <div className="h-16 w-14 shrink-0 overflow-hidden rounded-md bg-[var(--indigo-deep)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.imageUrl && <img src={p.imageUrl} alt={productImageAlt(p.name, p.category)} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{p.name}</p>
                        <p className="text-sm text-muted-foreground">{p.category} · {p.priceText}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Select
                          value={p.availability}
                          onValueChange={(v) => quickUpdate.mutate({ ...p, availability: v as AvailabilityStatus })}
                        >
                          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {AVAILABILITY_OPTIONS.map((a) => (
                              <SelectItem key={a} value={a}>{AVAILABILITY_LABELS[a]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <label className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                          <Switch
                            checked={p.isFeatured}
                            onCheckedChange={(v) => quickUpdate.mutate({ ...p, isFeatured: v })}
                          /> Featured
                        </label>
                        <label className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                          <Switch
                            checked={p.isVisible}
                            onCheckedChange={(v) => quickUpdate.mutate({ ...p, isVisible: v })}
                          /> Visible
                        </label>
                        <Button variant="ghost" size="icon" onClick={() => openEdit(p)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </TabsContent>

          {/* Categories */}
          <TabsContent value="categories" className="mt-6"><CategoriesPanel /></TabsContent>

          {/* Featured */}
          <TabsContent value="featured" className="mt-6">
            <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Featured products</h2>
            <p className="mb-5 text-sm text-muted-foreground">Choose which products appear in the Featured section on the homepage.</p>
            {products.isLoading ? (
              <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <ul className="divide-y divide-border">
                  {products.data?.products.map((p) => (
                    <li key={p.id} className="flex items-center gap-4 p-4">
                      <div className="h-12 w-10 shrink-0 overflow-hidden rounded bg-[var(--indigo-deep)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.imageUrl && <img src={p.imageUrl} alt={productImageAlt(p.name, p.category)} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">{p.name}</p>
                        <p className="text-sm text-muted-foreground">{p.category}</p>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Switch checked={p.isFeatured} onCheckedChange={(v) => quickUpdate.mutate({ ...p, isFeatured: v })} /> Featured
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </TabsContent>

          {/* Bulk pricing */}
          <TabsContent value="pricing" className="mt-6"><BulkPricePanel /></TabsContent>

          <TabsContent value="promotions" className="mt-6"><PromotionsPanel /></TabsContent>

          <TabsContent value="seo" className="mt-6"><AltTextPanel /></TabsContent>

          {/* Enquiries */}
          <TabsContent value="enquiries" className="mt-6"><EnquiriesPanel /></TabsContent>

          {/* Testimonials */}
          <TabsContent value="testimonials" className="mt-6"><TestimonialsPanel /></TabsContent>

          <TabsContent value="blog" className="mt-6"><BlogPanel /></TabsContent>

          <TabsContent value="circle" className="mt-6"><CirclePanel /></TabsContent>

          <TabsContent value="orders" className="mt-6"><OrdersPanel /></TabsContent>

          {/* Banner */}
          <TabsContent value="banner" className="mt-6"><BannerPanel /></TabsContent>

          {/* Business */}
          <TabsContent value="business" className="mt-6"><BusinessPanel /></TabsContent>
        </Tabs>
      </main>

      {/* Add / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{form.id ? "Edit product" : "Add product"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="p-name">Name</Label>
              <Input id="p-name" value={form.name} maxLength={150}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {categoryNames.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="p-price">Price</Label>
                <Input id="p-price" value={form.priceText} placeholder="₦8,500 / yard" maxLength={60}
                  onChange={(e) => setForm((f) => ({ ...f, priceText: e.target.value }))} className="mt-1.5" />
                {form.priceText.trim() && (() => {
                  const parsed = parsePriceText(form.priceText);
                  return (
                    <p className={`mt-1 text-xs ${parsed ? "text-muted-foreground" : "text-destructive"}`}>
                      {parsed
                        ? `Checkout charges ${formatNaira(parsed.price)} ${unitLabel(parsed.unit)}${
                            parsed.minimumOrderQuantity > 1
                              ? `, minimum ${quantityLabel(parsed.minimumOrderQuantity, parsed.unit)}`
                              : ""
                          }`
                        : "Add an amount so customers can buy this online"}
                    </p>
                  );
                })()}
              </div>
            </div>
            <div>
              <Label htmlFor="p-desc">Description</Label>
              <Textarea id="p-desc" value={form.description} rows={3} maxLength={600}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1.5" />
            </div>
            <div>
              <Label>Product image</Label>
              <div className="mt-1.5 flex items-center gap-4">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-[var(--indigo-deep)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {form.imagePreview && <img src={form.imagePreview} alt={form.name ? productImageAlt(form.name, form.category) : "Product image preview"} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-secondary">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? "Uploading…" : "Upload image"}
                  <input type="file" accept="image/*" className="hidden"
                    onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImageUpload(file); }} />
                </label>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div>
                <Label>Availability</Label>
                <Select value={form.availability} onValueChange={(v) => setForm((f) => ({ ...f, availability: v as AvailabilityStatus }))}>
                  <SelectTrigger className="mt-1.5 w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {AVAILABILITY_OPTIONS.map((a) => <SelectItem key={a} value={a}>{AVAILABILITY_LABELS[a]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <Switch checked={form.isFeatured} onCheckedChange={(v) => setForm((f) => ({ ...f, isFeatured: v }))} /> Featured
              </label>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <Switch checked={form.isVisible} onCheckedChange={(v) => setForm((f) => ({ ...f, isVisible: v }))} /> Visible
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending || uploading}>
              {saveMutation.isPending ? "Saving…" : "Save product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" will be permanently removed from your shop. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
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
