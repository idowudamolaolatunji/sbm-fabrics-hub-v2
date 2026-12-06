"use client";

import { useEffect, useState, useTransition, type ComponentType } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2, LogOut, Loader2, Upload, MessageSquare, Package,
  FolderTree, Settings, TrendingUp, Sparkles, BadgePercent, Newspaper,
  Users, ShoppingBag, LayoutDashboard, Menu, Search, Truck, X, Star,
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
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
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
import { MAX_PRODUCT_IMAGES, type PublicProduct, type AvailabilityStatus } from "@/lib/types";
import { CategoriesPanel } from "@/components/admin/categories-panel";
import { TestimonialsPanel } from "@/components/admin/testimonials-panel";
import { EnquiriesPanel } from "@/components/admin/enquiries-panel";
import { BulkPricePanel } from "@/components/admin/bulk-price-panel";
import { PromotionsPanel } from "@/components/admin/promotions-panel";
import { BannerPanel, BusinessPanel, PasswordPanel } from "@/components/admin/settings-panels";
import { BlogPanel } from "@/components/admin/blog-panel";
import { CirclePanel } from "@/components/admin/circle-panel";
import { OrdersPanel } from "@/components/admin/orders-panel";
import { AnalyticsPanel } from "@/components/admin/analytics-panel";
import { Pager, Thumb, usePaged } from "@/components/admin/list-helpers";
import { formatNaira, lineTotal, priceLabel, quantityLabel, unitLabel } from "@/lib/price";
import { isSoldOut } from "@/lib/stock";
import { NairaInput } from "@/components/naira-input";
import { DeliveryRatesPanel } from "@/components/admin/delivery-rates-panel";
import { cn } from "@/lib/utils";

type Section =
  | "home" | "products" | "orders" | "delivery" | "categories" | "pricing" | "promotions"
  | "enquiries" | "testimonials" | "blog" | "circle" | "settings";

const NAV: { value: Section; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { value: "home", label: "Home", icon: LayoutDashboard },
  { value: "products", label: "Products", icon: Package },
  { value: "orders", label: "Orders", icon: ShoppingBag },
  { value: "delivery", label: "Delivery rates", icon: Truck },
  { value: "categories", label: "Categories", icon: FolderTree },
  { value: "pricing", label: "Bulk pricing", icon: TrendingUp },
  { value: "promotions", label: "Promotions", icon: BadgePercent },
  { value: "enquiries", label: "Enquiries", icon: MessageSquare },
  { value: "testimonials", label: "Testimonials", icon: Sparkles },
  { value: "blog", label: "Blog", icon: Newspaper },
  { value: "circle", label: "Circle", icon: Users },
  { value: "settings", label: "Settings", icon: Settings },
];

const isSection = (v: string | null): v is Section => NAV.some((n) => n.value === v);

/** The open section lives in ?section= so a refresh or shared link opens the same page. */
function useSection() {
  const [section, setSection] = useState<Section>("home");
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("section");
    if (isSection(fromUrl)) setSection(fromUrl);
  }, []);
  function go(next: Section) {
    setSection(next);
    const url = new URL(window.location.href);
    if (next === "home") url.searchParams.delete("section");
    else url.searchParams.set("section", next);
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0 });
  }
  return [section, go] as const;
}

function NavList({ section, onSelect }: { section: Section; onSelect: (s: Section) => void }) {
  return (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1">
        {NAV.map(({ value, label, icon: Icon }) => (
          <li key={value}>
            <button
              onClick={() => onSelect(value)}
              aria-current={section === value ? "page" : undefined}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                section === value
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" /> {label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const adminProductsQuery = queryOptions({
  queryKey: ["admin-products"],
  queryFn: async () => unwrap(await getAdminProducts()),
});

const AVAILABILITY_OPTIONS: AvailabilityState[] = ["in_stock", "out_of_stock"];

// Offered in the unit box; any other unit can still be typed. Singular: "5 yards" is built from "yard".
const UNIT_SUGGESTIONS = ["yard", "set", "piece", "bundle", "frame", "metre", "roll"];

const FLAG_FILTERS = {
  all: { label: "Featured & visible: any", match: () => true },
  featured: { label: "Featured", match: (p: PublicProduct) => p.isFeatured },
  notFeatured: { label: "Not featured", match: (p: PublicProduct) => !p.isFeatured },
  visible: { label: "Visible", match: (p: PublicProduct) => p.isVisible },
  hidden: { label: "Hidden", match: (p: PublicProduct) => !p.isVisible },
} satisfies Record<string, { label: string; match: (p: PublicProduct) => boolean }>;

type FormState = {
  id?: string;
  name: string;
  category: string;
  price: number | null;
  priceUnit: string;
  minimumOrderQuantity: string;
  /** Blank = stock not tracked. */
  stock: string;
  description: string;
  /** Every photo, the main one first: its Cloudinary URL and what to preview it with. */
  images: { url: string; preview: string }[];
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
    name: "", category: categoryNames[0] ?? "", price: null, priceUnit: "yard", minimumOrderQuantity: "1", stock: "",
    description: "",
    images: [], availability: "in_stock", isFeatured: false, isVisible: true,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PublicProduct | null>(null);
  const [section, go] = useSection();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | AvailabilityStatus>("all");
  const [flagFilter, setFlagFilter] = useState<keyof typeof FLAG_FILTERS>("all");
  const allProducts = products.data?.products ?? [];
  const query = search.trim().toLowerCase();
  const filteredProducts = allProducts.filter(
    (p) =>
      (!query || p.name.toLowerCase().includes(query) || p.description.toLowerCase().includes(query)) &&
      (categoryFilter === "all" || p.category === categoryFilter) &&
      (availabilityFilter === "all" || p.availability === availabilityFilter) &&
      FLAG_FILTERS[flagFilter].match(p),
  );
  const paged = usePaged(filteredProducts, `${query}|${categoryFilter}|${availabilityFilter}|${flagFilter}`);

  function invalidateProducts() {
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["public-products"] });
    qc.invalidateQueries({ queryKey: ["featured-products"] });
  }

  const saveMutation = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = {
        name: f.name, category: f.category, price: f.price, priceUnit: f.priceUnit,
        minimumOrderQuantity: Number(f.minimumOrderQuantity),
        stock: f.stock.trim() === "" ? null : Number(f.stock),
        description: f.description, imageUrl: f.images[0]?.url ?? null, images: f.images.map((i) => i.url),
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
          id: p.id, name: p.name, category: p.category, price: p.price, priceUnit: p.priceUnit,
          minimumOrderQuantity: p.minimumOrderQuantity, stock: p.stock,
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
      id: p.id, name: p.name, category: p.category, price: p.price, priceUnit: p.priceUnit ?? "",
      minimumOrderQuantity: String(p.minimumOrderQuantity), stock: p.stock === null ? "" : String(p.stock),
      description: p.description, images: p.images.map((url) => ({ url, preview: url })),
      availability: p.availability, isFeatured: p.isFeatured, isVisible: p.isVisible,
    });
    setDialogOpen(true);
  }

  /** Uploads the chosen photos one by one, up to MAX_PRODUCT_IMAGES in all. */
  async function handleImageUploads(files: File[]) {
    const room = MAX_PRODUCT_IMAGES - form.images.length;
    if (files.length > room) {
      toast.error(`Up to ${MAX_PRODUCT_IMAGES} images per product${room > 0 ? `; adding the first ${room}` : ""}`);
    }
    setUploading(true);
    try {
      for (const file of files.slice(0, Math.max(0, room))) await handleImageUpload(file);
    } finally {
      setUploading(false);
    }
  }

  async function handleImageUpload(file: File) {
    if (file.size > 25 * 1024 * 1024) { toast.error("Image must be under 25MB"); return; }
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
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
      const preview = URL.createObjectURL(optimized);
      setForm((f) => ({ ...f, images: [...f.images, { url, preview }].slice(0, MAX_PRODUCT_IMAGES) }));
      toast.success(savedLabel ? `Image optimised (${savedLabel}) — remember to save` : "Image ready — remember to save");
    } catch {
      toast.error("Could not process this image");
    }
  }

  function select(next: Section) {
    go(next);
    setMenuOpen(false);
  }

  const current = NAV.find((n) => n.value === section)!;

  return (
    <div className="min-h-screen bg-background lg:flex">
      {/* Desktop side menu */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <BrandMark className="h-8 w-8 shrink-0" />
          <span className="truncate font-serif text-lg font-bold text-primary">SBM Admin</span>
        </div>
        <NavList section={section} onSelect={select} />
        <div className="border-t border-border p-3">
          <Button variant="outline" className="min-h-11 w-full" onClick={onSignOut}><LogOut className="h-4 w-4" /> Sign out</Button>
        </div>
      </aside>

      {/* Mobile side menu */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="flex w-72 flex-col gap-0 p-0">
          <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
            <BrandMark className="h-8 w-8 shrink-0" />
            <SheetTitle className="truncate font-serif text-lg font-bold text-primary">SBM Admin</SheetTitle>
          </div>
          <NavList section={section} onSelect={select} />
          <div className="border-t border-border p-3">
            <Button variant="outline" className="min-h-11 w-full" onClick={onSignOut}><LogOut className="h-4 w-4" /> Sign out</Button>
          </div>
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur lg:hidden">
          <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <span className="truncate font-serif text-lg font-bold text-primary">{current.label}</span>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          {section === "home" && <AnalyticsPanel />}

          {section === "products" && (
            <>
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-bold text-foreground">
                  Products {products.data && <span className="text-muted-foreground">({products.data.products.length})</span>}
                </h2>
                <Button onClick={openAdd}><Plus className="h-4 w-4" /> Add product</Button>
              </div>

              <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search products"
                    aria-label="Search products"
                    className="h-11 pl-9"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-11 lg:w-44" aria-label="Filter by category"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {categoryNames.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={availabilityFilter} onValueChange={(v) => setAvailabilityFilter(v as typeof availabilityFilter)}>
                  <SelectTrigger className="h-11 lg:w-40" aria-label="Filter by availability"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any availability</SelectItem>
                    {AVAILABILITY_OPTIONS.map((a) => <SelectItem key={a} value={a}>{AVAILABILITY_LABELS[a]}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={flagFilter} onValueChange={(v) => setFlagFilter(v as typeof flagFilter)}>
                  <SelectTrigger className="h-11 lg:w-52" aria-label="Filter by featured or visible"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(FLAG_FILTERS).map(([value, f]) => <SelectItem key={value} value={value}>{f.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {products.isLoading ? (
                <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" /></div>
              ) : filteredProducts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
                  {allProducts.length === 0 ? "No products yet." : "No products match your search."}
                </div>
              ) : (
                <>
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <ul className="divide-y divide-border">
                      {paged.items.map((p) => (
                        // Phones: details on top, controls on their own row underneath. Wider: one row.
                        <li key={p.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4">
                          <div className="flex min-w-0 flex-1 items-start gap-3 md:items-center md:gap-4">
                            <Thumb src={p.imageUrl} alt={productImageAlt(p.name, p.category)} className="h-16 w-14 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-2 font-medium text-foreground md:truncate">{p.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {p.category} · {p.price === null ? "No price" : priceLabel(p.price, p.priceUnit)}
                              </p>
                              {((p.price !== null && p.minimumOrderQuantity > 1) || p.stock !== null) && (
                                <p className="text-xs text-muted-foreground">
                                  {p.price !== null && p.minimumOrderQuantity > 1 &&
                                    `${formatNaira(lineTotal(p.price, p.minimumOrderQuantity))} / ${quantityLabel(p.minimumOrderQuantity, p.priceUnit)}`}
                                  {p.price !== null && p.minimumOrderQuantity > 1 && p.stock !== null && " · "}
                                  {p.stock !== null && `${quantityLabel(p.stock, p.priceUnit)} in stock`}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 md:shrink-0 md:border-0 md:pt-0">
                            <Select
                              value={p.availability}
                              onValueChange={(v) => quickUpdate.mutate({ ...p, availability: v as AvailabilityStatus })}
                            >
                              <SelectTrigger className="h-9 w-36 text-xs" aria-label={`Availability of ${p.name}`}><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {AVAILABILITY_OPTIONS.map((a) => (
                                  <SelectItem key={a} value={a}>{AVAILABILITY_LABELS[a]}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <label className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Switch
                                checked={p.isFeatured}
                                onCheckedChange={(v) => quickUpdate.mutate({ ...p, isFeatured: v })}
                              /> Featured
                            </label>
                            <label className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Switch
                                checked={p.isVisible}
                                onCheckedChange={(v) => quickUpdate.mutate({ ...p, isVisible: v })}
                              /> Visible
                            </label>
                            <div className="ml-auto flex items-center md:ml-0">
                              <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setDeleteTarget(p)} aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Pager {...paged} />
                </>
              )}
            </>
          )}

          {section === "orders" && <OrdersPanel />}
          {section === "delivery" && <DeliveryRatesPanel />}
          {section === "categories" && <CategoriesPanel />}
          {section === "pricing" && <BulkPricePanel />}
          {section === "promotions" && <PromotionsPanel />}
          {section === "enquiries" && <EnquiriesPanel />}
          {section === "testimonials" && <TestimonialsPanel />}
          {section === "blog" && <BlogPanel />}
          {section === "circle" && <CirclePanel />}

          {section === "settings" && (
            <div className="space-y-10">
              <BusinessPanel />
              <div className="border-t border-border pt-10"><BannerPanel /></div>
              <div className="border-t border-border pt-10"><PasswordPanel /></div>
            </div>
          )}
        </main>
      </div>

      {/* Add / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{form.id ? "Edit product" : "Add product"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="p-name">Name</Label>
              <Input id="p-name" value={form.name} maxLength={150}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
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
                <Label htmlFor="p-price">Price per unit</Label>
                <NairaInput id="p-price" value={form.price} placeholder="₦8,500"
                  onValueChange={(price) => setForm((f) => ({ ...f, price }))} className="mt-1.5" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="col-span-2 sm:col-span-1">
                <Label htmlFor="p-unit">Unit</Label>
                <Input id="p-unit" value={form.priceUnit} placeholder="yard" maxLength={30} list="p-unit-options"
                  onChange={(e) => setForm((f) => ({ ...f, priceUnit: e.target.value }))} className="mt-1.5" />
                <datalist id="p-unit-options">
                  {UNIT_SUGGESTIONS.map((u) => <option key={u} value={u} />)}
                </datalist>
              </div>
              <div>
                <Label htmlFor="p-min">Minimum order</Label>
                <Input id="p-min" type="number" inputMode="numeric" min={1} step={1} value={form.minimumOrderQuantity}
                  onChange={(e) => setForm((f) => ({ ...f, minimumOrderQuantity: e.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="p-stock">Stock</Label>
                <Input id="p-stock" type="number" inputMode="numeric" min={0} step={1} value={form.stock} placeholder="Not tracked"
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} className="mt-1.5" />
              </div>
            </div>
            {(() => {
              const unit = form.priceUnit.trim().toLowerCase() || null;
              const min = Math.max(1, Math.floor(Number(form.minimumOrderQuantity)) || 1);
              const stock = form.stock.trim() === "" ? null : Math.floor(Number(form.stock));
              return (
                <p className={`-mt-2 text-xs ${form.price ? "text-muted-foreground" : "text-destructive"}`}>
                  {form.price
                    ? `Customers pay ${formatNaira(form.price)} ${unitLabel(unit)}${
                        min > 1 ? `, ${formatNaira(lineTotal(form.price, min))} per ${quantityLabel(min, unit)}` : ""
                      }.${
                        stock !== null && isSoldOut(stock, min) ? " Stock can't fill the minimum order, so it will show as out of stock." : ""
                      }`
                    : "Add a price so customers can buy this online"}
                </p>
              );
            })()}
            <div>
              <Label htmlFor="p-desc">Description</Label>
              <Textarea id="p-desc" value={form.description} rows={3} maxLength={600}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1.5" />
            </div>
            <div>
              <Label>Product images <span className="font-normal text-muted-foreground">(up to {MAX_PRODUCT_IMAGES}, the first is the main photo)</span></Label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                {form.images.map((img, i) => (
                  <div key={img.url} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md bg-[var(--indigo-deep)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.preview} alt={form.name ? productImageAlt(form.name, form.category) : `Product image ${i + 1}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    {i === 0 ? (
                      <span className="absolute bottom-0 inset-x-0 bg-primary/90 py-0.5 text-center text-[10px] font-semibold text-primary-foreground">Main</span>
                    ) : (
                      <button type="button" aria-label={`Make image ${i + 1} the main photo`} title="Make main"
                        onClick={() => setForm((f) => ({ ...f, images: [f.images[i], ...f.images.filter((_, j) => j !== i)] }))}
                        className="absolute bottom-1 left-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground hover:text-primary">
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button type="button" aria-label={`Remove image ${i + 1}`} title="Remove"
                      onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }))}
                      className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground hover:text-destructive">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {form.images.length < MAX_PRODUCT_IMAGES && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-secondary has-[:disabled]:pointer-events-none has-[:disabled]:opacity-60">
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {uploading ? "Uploading…" : form.images.length ? "Add images" : "Upload images"}
                    <input type="file" accept="image/*" multiple className="hidden" disabled={uploading}
                      onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) handleImageUploads(files); }} />
                  </label>
                )}
              </div>
              {form.id && <p className="mt-1.5 text-xs text-muted-foreground">Removed photos are deleted for good when you save.</p>}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div>
                <Label>Availability</Label>
                <Select value={form.availability} onValueChange={(v) => setForm((f) => ({ ...f, availability: v as AvailabilityStatus }))}>
                  <SelectTrigger className="mt-1.5 w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {AVAILABILITY_OPTIONS.map((a) => <SelectItem key={a} value={a}>{AVAILABILITY_LABELS[a]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <label className="flex items-center gap-2 text-sm sm:mt-6">
                <Switch checked={form.isFeatured} onCheckedChange={(v) => setForm((f) => ({ ...f, isFeatured: v }))} /> Featured
              </label>
              <label className="flex items-center gap-2 text-sm sm:mt-6">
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
