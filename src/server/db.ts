// Cached Mongoose connection.
//
// Next.js dev hot-reload re-evaluates modules, so the connection (and the
// in-flight connect promise) lives on `globalThis` to avoid opening a new pool
// on every edit. Serverless runtimes reuse the same cache across warm requests.
//
// NOTE: deliberately no `import "server-only"` here — the tsx scripts in
// /scripts (create-admin, migrate) reuse this helper outside of Next.js.
import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  lastFailureAt: number;
};

// After a failed connect, fail fast for a few seconds so one page with several
// queries shows its fallback state quickly instead of waiting on each query.
const FAIL_FAST_MS = 5000;

const globalForMongoose = globalThis as unknown as { __sbmMongoose?: MongooseCache };
const cached: MongooseCache =
  globalForMongoose.__sbmMongoose ?? (globalForMongoose.__sbmMongoose = { conn: null, promise: null, lastFailureAt: 0 });

export class DatabaseUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  // Safety net: public pages are rendered dynamically, so nothing should ever
  // reach the database during `next build`. If something does, fail fast
  // instead of silently connecting from a build machine.
  if (process.env.NEXT_PHASE === "phase-production-build") {
    throw new DatabaseUnavailableError("Database access is disabled during `next build`.");
  }

  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;

  const uri = process.env.MONGO_URL;
  if (!uri) throw new DatabaseUnavailableError("MONGO_URL is not set.");

  if (!cached.promise && Date.now() - cached.lastFailureAt < FAIL_FAST_MS) {
    throw new DatabaseUnavailableError("Database is unreachable (retrying shortly).");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        // Allow a later request to retry instead of caching the failure.
        cached.promise = null;
        cached.lastFailureAt = Date.now();
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function disconnectDB() {
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}
