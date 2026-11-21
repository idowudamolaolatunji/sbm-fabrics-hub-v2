/**
 * One-off migration: Supabase backup (JSON + photo zip) -> MongoDB + Cloudinary.
 *
 *   npm run migrate:dry-run          # touches neither MongoDB nor Cloudinary
 *   npm run migrate                  # real run (needs MONGO_URL + CLOUDINARY_* in .env.local)
 *
 * Options:
 *   --dry-run            Print the plan and per-collection counts only.
 *   --backup-dir <path>  Folder containing sbm-fabrics-hub-backup-*.json and
 *                        storage-files.zip. Default: ./migration/backup, then
 *                        ../sbm-fabrics-hub/backup.
 *   --skip-images        Real run without Cloudinary: product photos are not
 *                        uploaded and existing product image URLs are left as-is.
 *
 * Idempotent: every document is upserted by `legacyId` (the old Supabase uuid),
 * so the script can be re-run safely. Photos use deterministic Cloudinary
 * public ids with overwrite=false, so re-runs reuse the already-uploaded asset.
 * Admin users are NOT migrated (user_roles is skipped) — use `npm run create-admin`.
 */
import fs from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import type { Model } from "mongoose";
import { loadEnv } from "./load-env";

loadEnv();

/* --------------------------------- CLI ----------------------------------- */

const argv = process.argv.slice(2);
const DRY_RUN = argv.includes("--dry-run");
const SKIP_IMAGES = argv.includes("--skip-images");
const backupDirArg = (() => {
  const i = argv.indexOf("--backup-dir");
  return i >= 0 ? argv[i + 1] : undefined;
})();

const PRODUCT_FOLDER = "sbm-fabrics/products";
const BLOG_ASSET_DIR = path.resolve(process.cwd(), "public/assets/blog");

/* ------------------------------ Backup types ----------------------------- */

type Row = Record<string, unknown>;
type CategoryRow = {
  id: string;
  name: string;
  sort_order: number;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
};
type ProductRow = {
  id: string;
  name: string;
  category: string;
  price_text: string;
  description: string | null;
  image_url: string | null;
  in_stock: boolean;
  is_featured: boolean;
  is_visible: boolean;
  sort_order: number;
  availability: "in_stock" | "out_of_stock" | "made_to_order";
  discount_percent: number | null;
  sale_price_text: string | null;
  created_at: string;
  updated_at: string;
};
type BlogRow = {
  id: string;
  title: string;
  slug: string;
  category: string;
  reading_time: string;
  excerpt: string;
  content: string;
  featured_image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};
type TestimonialRow = {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};
type SettingsRow = {
  id: string;
  banner_headline: string;
  banner_subheading: string;
  banner_promo: string;
  whatsapp_number: string;
  contact_email: string;
  business_address: string;
  created_at: string;
  updated_at: string;
};
type SubscriberRow = { id: string; contact: string; source: string; created_at: string };
type ContactRow = {
  id: string;
  name: string;
  email: string;
  message: string;
  status: "new" | "replied" | "closed";
  admin_notes: string;
  created_at: string;
};
type EmailLogRow = {
  id: string;
  to_email: string;
  template: string;
  subject: string;
  status: string;
  provider_id: string | null;
  error: string | null;
  metadata: unknown;
  created_at: string;
};

type Tables = {
  categories: CategoryRow[];
  products: ProductRow[];
  blog_posts: BlogRow[];
  testimonials: TestimonialRow[];
  site_settings: SettingsRow[];
  circle_subscribers: SubscriberRow[];
  contact_messages: ContactRow[];
  email_logs: EmailLogRow[];
  user_roles: Row[];
};

/* -------------------------------- Helpers -------------------------------- */

const log = (...args: unknown[]) => console.log(...args);
const date = (v: string | null | undefined) => (v ? new Date(v) : null);

function resolveBackupDir(): string {
  const candidates = backupDirArg
    ? [path.resolve(backupDirArg)]
    : [
        path.resolve(process.cwd(), "migration/backup"),
        path.resolve(process.cwd(), "../sbm-fabrics-hub/backup"),
      ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.readdirSync(dir).some((f) => /^sbm-fabrics-hub-backup-.*\.json$/.test(f))) {
      return dir;
    }
  }
  throw new Error(`No backup found. Looked in:\n  ${candidates.join("\n  ")}`);
}

function loadBackup(dir: string) {
  const jsonFile = fs
    .readdirSync(dir)
    .filter((f) => /^sbm-fabrics-hub-backup-.*\.json$/.test(f))
    .sort()
    .at(-1)!;
  const parsed = JSON.parse(fs.readFileSync(path.join(dir, jsonFile), "utf8")) as {
    tables: Partial<Tables>;
    exported_at?: string;
  };
  const t = parsed.tables;
  const tables: Tables = {
    categories: t.categories ?? [],
    products: t.products ?? [],
    blog_posts: t.blog_posts ?? [],
    testimonials: t.testimonials ?? [],
    site_settings: t.site_settings ?? [],
    circle_subscribers: t.circle_subscribers ?? [],
    contact_messages: t.contact_messages ?? [],
    email_logs: t.email_logs ?? [],
    user_roles: t.user_roles ?? [],
  };

  const zipPath = path.join(dir, "storage-files.zip");
  const files = new Map<string, Uint8Array>();
  if (fs.existsSync(zipPath)) {
    const entries = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
    for (const [name, data] of Object.entries(entries)) {
      if (!name.endsWith("/")) files.set(name, data);
    }
  }
  return { jsonFile, exportedAt: parsed.exported_at, tables, zipPath, files };
}

/** "ankara-classic/classic-01-lime-garden.webp" -> "ankara-classic/classic-01-lime-garden" */
function publicIdFor(storagePath: string): string {
  return storagePath
    .replace(/\.[^./]+$/, "")
    .split("/")
    .map((seg) =>
      seg
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    )
    .filter(Boolean)
    .join("/");
}

function mimeFor(file: string): string {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".avif") return "image/avif";
  return "image/jpeg";
}

/** "/__l5e/assets-v1/<id>/inspo-camel-agbada-set.webp" -> "/assets/blog/inspo-camel-agbada-set.webp" */
function blogCoverPath(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/^\/__l5e\/assets-v1\/[^/]+\/(.+)$/);
  return m ? `/assets/blog/${m[1]}` : url;
}

function rewriteLovableUrls(html: string): string {
  return html.replace(/\/__l5e\/assets-v1\/[^/"')\s]+\/([^"')\s]+)/g, "/assets/blog/$1");
}

async function pool<T>(items: T[], size: number, fn: (item: T, index: number) => Promise<void>) {
  let next = 0;
  const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

/* --------------------------------- Plan ---------------------------------- */

function buildPlan(tables: Tables, files: Map<string, Uint8Array>) {
  const referencedPaths = [
    ...new Set(tables.products.map((p) => p.image_url).filter((p): p is string => !!p)),
  ];
  const missingPhotos = referencedPaths.filter((p) => !files.has(p));
  const photosToUpload = referencedPaths.filter((p) => files.has(p));
  const unreferencedFiles = [...files.keys()].filter((f) => !referencedPaths.includes(f));
  const publicIds = photosToUpload.map(publicIdFor);
  const publicIdCollisions = publicIds.filter((id, i) => publicIds.indexOf(id) !== i);

  const blogCovers = tables.blog_posts.map((p) => {
    const local = blogCoverPath(p.featured_image_url);
    const exists =
      !local || !local.startsWith("/assets/blog/")
        ? null
        : fs.existsSync(path.join(BLOG_ASSET_DIR, local.replace("/assets/blog/", "")));
    return { slug: p.slug, from: p.featured_image_url, to: local, exists };
  });

  const categoryNameById = new Map(tables.categories.map((c) => [c.id, c.name]));
  const orphanParents = tables.categories.filter(
    (c) => c.parent_id && !categoryNameById.has(c.parent_id),
  );
  const knownCategoryNames = new Set(tables.categories.map((c) => c.name));
  const productsWithUnknownCategory = tables.products.filter(
    (p) => !knownCategoryNames.has(p.category),
  );

  return {
    referencedPaths,
    photosToUpload,
    missingPhotos,
    unreferencedFiles,
    blogCovers,
    categoryNameById,
    orphanParents,
    productsWithUnknownCategory,
    publicIdCollisions,
  };
}

function printPlan(
  tables: Tables,
  plan: ReturnType<typeof buildPlan>,
  meta: { dir: string; jsonFile: string; exportedAt?: string; zipFiles: number },
) {
  log(`\nBackup:  ${path.join(meta.dir, meta.jsonFile)}`);
  if (meta.exportedAt) log(`Exported: ${meta.exportedAt}`);
  log(`Photo zip: ${meta.zipFiles} files\n`);

  log("Categories (inserted first; parent uuid -> new ObjectId in a second pass):");
  for (const c of [...tables.categories].sort((a, b) => a.sort_order - b.sort_order)) {
    const parent = c.parent_id ? plan.categoryNameById.get(c.parent_id) ?? "?missing?" : null;
    log(`  ${String(c.sort_order).padStart(3)}  ${c.name}${parent ? `  (under ${parent})` : ""}`);
  }
  if (plan.orphanParents.length) {
    log(`  ! ${plan.orphanParents.length} categor(ies) point at a missing parent -> parent will be null`);
  }

  log(`\nProduct photos -> Cloudinary folder "${PRODUCT_FOLDER}":`);
  log(`  ${plan.photosToUpload.length} distinct photos to upload (referenced by ${tables.products.filter((p) => p.image_url).length} products)`);
  for (const p of plan.photosToUpload.slice(0, 5)) {
    log(`    ${p}  ->  ${PRODUCT_FOLDER}/${publicIdFor(p)}`);
  }
  if (plan.photosToUpload.length > 5) log(`    … and ${plan.photosToUpload.length - 5} more`);
  log(`  ${tables.products.filter((p) => !p.image_url).length} products have no photo (imageUrl stays null)`);
  if (plan.missingPhotos.length) {
    log(`  ! ${plan.missingPhotos.length} referenced photo(s) missing from the zip (imageUrl -> null):`);
    plan.missingPhotos.forEach((p) => log(`      ${p}`));
  }
  if (plan.unreferencedFiles.length) {
    log(`  ${plan.unreferencedFiles.length} zip file(s) not referenced by any product (not uploaded):`);
    plan.unreferencedFiles.forEach((p) => log(`      ${p}`));
  }
  if (plan.publicIdCollisions.length) {
    log(`  ! Cloudinary public id collision(s): ${plan.publicIdCollisions.join(", ")}`);
  }
  if (plan.productsWithUnknownCategory.length) {
    log(`  ! ${plan.productsWithUnknownCategory.length} product(s) use a category name with no category row`);
  }

  log("\nBlog covers -> local /public paths:");
  for (const b of plan.blogCovers) {
    const flag = b.exists === false ? "  ! FILE MISSING in public/assets/blog" : "";
    log(`  ${b.slug}: ${b.to ?? "(none)"}${flag}`);
  }

  log("\nSkipped: user_roles (" + tables.user_roles.length + " row) — create the admin with `npm run create-admin`.");
}

const COLLECTIONS: { table: keyof Tables; collection: string }[] = [
  { table: "categories", collection: "categories" },
  { table: "products", collection: "products" },
  { table: "blog_posts", collection: "blogposts" },
  { table: "testimonials", collection: "testimonials" },
  { table: "site_settings", collection: "sitesettings" },
  { table: "circle_subscribers", collection: "circlesubscribers" },
  { table: "contact_messages", collection: "contactmessages" },
  { table: "email_logs", collection: "emaillogs" },
];

/* ------------------------------ Real migration --------------------------- */

async function upsertByLegacy(
  model: Model<any>, // eslint-disable-line @typescript-eslint/no-explicit-any
  legacyId: string,
  doc: Record<string, unknown>,
  fallback?: Record<string, unknown>,
): Promise<{ id: string; created: boolean }> {
  let existing = await model.findOne({ legacyId }).select("_id").lean<{ _id: unknown } | null>();
  if (!existing && fallback) {
    // e.g. a category/post with the same unique name/slug created before migrating.
    existing = await model.findOne(fallback).select("_id").lean<{ _id: unknown } | null>();
  }
  const filter = existing ? { _id: existing._id } : { legacyId };
  await model.updateOne(
    filter,
    { $set: { ...doc, legacyId } },
    { upsert: true, timestamps: false, runValidators: true },
  );
  const saved = await model.findOne({ legacyId }).select("_id").lean<{ _id: unknown } | null>();
  return { id: String(saved!._id), created: !existing };
}

async function runMigration(tables: Tables, files: Map<string, Uint8Array>, plan: ReturnType<typeof buildPlan>) {
  if (!process.env.MONGO_URL) throw new Error("MONGO_URL is not set (add it to .env.local).");
  if (plan.publicIdCollisions.length) {
    throw new Error("Two photos map to the same Cloudinary public id — fix before migrating.");
  }

  const needsCloudinary = !SKIP_IMAGES && plan.photosToUpload.length > 0;
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
  if (needsCloudinary && !hasCloudinary) {
    throw new Error(
      "Cloudinary keys are missing (CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET).\n" +
        "Add them to .env.local, or re-run with --skip-images to migrate data without photos.",
    );
  }

  // 1) Photos -> Cloudinary
  const urlByPath = new Map<string, string>();
  if (needsCloudinary) {
    const { v2: cloudinary } = await import("cloudinary");
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    log(`\nUploading ${plan.photosToUpload.length} photos to Cloudinary…`);
    let done = 0;
    const failures: string[] = [];
    await pool(plan.photosToUpload, 4, async (storagePath) => {
      const data = files.get(storagePath)!;
      const dataUri = `data:${mimeFor(storagePath)};base64,${Buffer.from(data).toString("base64")}`;
      try {
        const res = await cloudinary.uploader.upload(dataUri, {
          folder: PRODUCT_FOLDER,
          public_id: publicIdFor(storagePath),
          overwrite: false,
          unique_filename: false,
          resource_type: "image",
        });
        urlByPath.set(storagePath, res.secure_url);
      } catch (error) {
        failures.push(`${storagePath}: ${(error as Error).message ?? error}`);
      }
      done += 1;
      if (done % 10 === 0 || done === plan.photosToUpload.length) {
        log(`  ${done}/${plan.photosToUpload.length}`);
      }
    });
    if (failures.length) {
      log(`  ! ${failures.length} upload(s) failed — those products keep imageUrl null (re-run to retry):`);
      failures.forEach((f) => log(`      ${f}`));
    }
  } else if (SKIP_IMAGES) {
    log("\n--skip-images: product photos not uploaded; existing imageUrl values are left unchanged.");
  }

  const { connectDB, disconnectDB } = await import("../src/server/db");
  const models = await import("../src/server/models");
  const conn = await connectDB();
  log(`\nConnected to MongoDB database "${conn.connection.name}".`);

  try {
    // Make sure unique indexes exist before upserting.
    await Promise.all(Object.values(models).map((m) => (m as Model<unknown>).init()));

    // 2) Categories — pass 1 without parents, pass 2 links parent uuid -> ObjectId.
    const categoryIdByLegacy = new Map<string, string>();
    for (const c of tables.categories) {
      const { id } = await upsertByLegacy(
        models.Category,
        c.id,
        { name: c.name, sortOrder: c.sort_order, createdAt: date(c.created_at), updatedAt: date(c.updated_at) },
        { name: c.name },
      );
      categoryIdByLegacy.set(c.id, id);
    }
    for (const c of tables.categories) {
      const parent = c.parent_id ? categoryIdByLegacy.get(c.parent_id) ?? null : null;
      await models.Category.updateOne(
        { _id: categoryIdByLegacy.get(c.id) },
        { $set: { parent } },
        { timestamps: false },
      );
    }
    log(`categories: ${tables.categories.length} upserted`);

    // 3) Products
    for (const p of tables.products) {
      const doc: Record<string, unknown> = {
        name: p.name,
        category: p.category,
        priceText: p.price_text,
        description: p.description ?? "",
        inStock: p.in_stock,
        availability: p.availability,
        isFeatured: p.is_featured,
        isVisible: p.is_visible,
        sortOrder: p.sort_order,
        discountPercent: p.discount_percent ?? null,
        salePriceText: p.sale_price_text ?? null,
        legacyImagePath: p.image_url ?? null,
        createdAt: date(p.created_at),
        updatedAt: date(p.updated_at),
      };
      if (!p.image_url) doc.imageUrl = null;
      else if (urlByPath.has(p.image_url)) doc.imageUrl = urlByPath.get(p.image_url);
      else if (!SKIP_IMAGES) doc.imageUrl = null; // missing from zip or failed upload
      await upsertByLegacy(models.Product, p.id, doc);
    }
    log(`products: ${tables.products.length} upserted`);

    // 4) Blog posts (covers -> /assets/blog/<file>)
    for (const b of tables.blog_posts) {
      await upsertByLegacy(
        models.BlogPost,
        b.id,
        {
          title: b.title,
          slug: b.slug.toLowerCase(),
          category: b.category,
          readingTime: b.reading_time,
          excerpt: b.excerpt ?? "",
          content: rewriteLovableUrls(b.content ?? ""),
          featuredImageUrl: blogCoverPath(b.featured_image_url),
          seoTitle: b.seo_title ?? null,
          seoDescription: b.seo_description ?? null,
          status: b.status,
          publishedAt: date(b.published_at),
          createdAt: date(b.created_at),
          updatedAt: date(b.updated_at),
        },
        { slug: b.slug.toLowerCase() },
      );
    }
    log(`blog posts: ${tables.blog_posts.length} upserted`);

    // 5) Testimonials
    for (const t of tables.testimonials) {
      await upsertByLegacy(models.Testimonial, t.id, {
        name: t.name,
        role: t.role ?? "",
        quote: t.quote,
        rating: t.rating,
        sortOrder: t.sort_order,
        isPublished: t.is_published,
        createdAt: date(t.created_at),
        updatedAt: date(t.updated_at),
      });
    }
    log(`testimonials: ${tables.testimonials.length} upserted`);

    // 6) Site settings (singleton)
    for (const s of tables.site_settings) {
      await upsertByLegacy(
        models.SiteSettings,
        s.id,
        {
          singleton: true,
          bannerHeadline: s.banner_headline ?? "",
          bannerSubheading: s.banner_subheading ?? "",
          bannerPromo: s.banner_promo ?? "",
          whatsappNumber: s.whatsapp_number ?? "",
          contactEmail: s.contact_email ?? "",
          businessAddress: s.business_address ?? "",
          createdAt: date(s.created_at),
          updatedAt: date(s.updated_at),
        },
        { singleton: true },
      );
    }
    log(`site settings: ${tables.site_settings.length} upserted`);

    // 7) Circle subscribers
    for (const s of tables.circle_subscribers) {
      await upsertByLegacy(models.CircleSubscriber, s.id, {
        contact: s.contact,
        source: s.source === "inline" ? "inline" : "popup",
        createdAt: date(s.created_at),
        updatedAt: date(s.created_at),
      });
    }
    log(`circle subscribers: ${tables.circle_subscribers.length} upserted`);

    // 8) Contact messages
    for (const m of tables.contact_messages) {
      await upsertByLegacy(models.ContactMessage, m.id, {
        name: m.name,
        email: m.email,
        message: m.message,
        status: m.status,
        adminNotes: m.admin_notes ?? "",
        createdAt: date(m.created_at),
        updatedAt: date(m.created_at),
      });
    }
    log(`contact messages: ${tables.contact_messages.length} upserted`);

    // 9) Email logs
    for (const e of tables.email_logs) {
      await upsertByLegacy(models.EmailLog, e.id, {
        toEmail: e.to_email,
        template: e.template,
        subject: e.subject,
        status: e.status === "sent" ? "sent" : "failed",
        providerId: e.provider_id ?? null,
        error: e.error ?? null,
        metadata: e.metadata ?? null,
        createdAt: date(e.created_at),
        updatedAt: date(e.created_at),
      });
    }
    log(`email logs: ${tables.email_logs.length} upserted`);

    // Final counts vs backup
    log("\nFinal counts (migrated docs with legacyId / total in collection / rows in backup):");
    const byTable: Record<string, Model<unknown>> = {
      categories: models.Category as unknown as Model<unknown>,
      products: models.Product as unknown as Model<unknown>,
      blog_posts: models.BlogPost as unknown as Model<unknown>,
      testimonials: models.Testimonial as unknown as Model<unknown>,
      site_settings: models.SiteSettings as unknown as Model<unknown>,
      circle_subscribers: models.CircleSubscriber as unknown as Model<unknown>,
      contact_messages: models.ContactMessage as unknown as Model<unknown>,
      email_logs: models.EmailLog as unknown as Model<unknown>,
    };
    let mismatch = false;
    for (const { table, collection } of COLLECTIONS) {
      const model = byTable[table];
      const migrated = await model.countDocuments({ legacyId: { $ne: null } });
      const total = await model.countDocuments({});
      const expected = tables[table].length;
      const ok = migrated === expected;
      if (!ok) mismatch = true;
      log(`  ${ok ? "OK " : "!! "} ${collection.padEnd(18)} ${String(migrated).padStart(4)} / ${String(total).padStart(4)} / ${String(expected).padStart(4)}`);
    }
    const withImages = await models.Product.countDocuments({ legacyId: { $ne: null }, imageUrl: { $ne: null } });
    log(`  products with a photo: ${withImages} (backup: ${tables.products.filter((p) => p.image_url).length})`);
    log(mismatch ? "\nSome counts differ from the backup — see above." : "\nAll collections match the backup.");
  } finally {
    await disconnectDB();
  }
}

/* --------------------------------- Main ---------------------------------- */

async function main() {
  const dir = resolveBackupDir();
  const { jsonFile, exportedAt, tables, files } = loadBackup(dir);
  const plan = buildPlan(tables, files);

  log(DRY_RUN ? "=== DRY RUN — no MongoDB or Cloudinary access ===" : "=== MIGRATION ===");
  printPlan(tables, plan, { dir, jsonFile, exportedAt, zipFiles: files.size });

  if (DRY_RUN) {
    log("\nWould upsert (by legacyId):");
    for (const { table, collection } of COLLECTIONS) {
      log(`  ${collection.padEnd(18)} ${String(tables[table].length).padStart(4)}`);
    }
    log(`  cloudinary uploads   ${String(SKIP_IMAGES ? 0 : plan.photosToUpload.length).padStart(4)}`);
    log("\nDry run complete. Nothing was written.");
    return;
  }

  await runMigration(tables, files, plan);
}

main().catch((error) => {
  console.error("\nMigration failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
