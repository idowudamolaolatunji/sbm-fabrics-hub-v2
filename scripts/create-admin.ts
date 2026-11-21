/**
 * Create (or reset the password of) the admin account.
 *
 *   npm run create-admin -- you@example.com 'a-strong-password'
 *
 * Re-running with the same email resets that admin's password.
 * Connects to the database in MONGO_URL (from .env.local).
 */
import bcrypt from "bcryptjs";
import { loadEnv } from "./load-env";

loadEnv();

async function main() {
  const [emailArg, password] = process.argv.slice(2);
  const email = (emailArg ?? "").trim().toLowerCase();

  if (!email || !password) {
    console.error("Usage: npm run create-admin -- <email> <password>");
    process.exit(1);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("That doesn't look like a valid email address.");
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("Please use a password of at least 10 characters.");
    process.exit(1);
  }

  const { connectDB, disconnectDB } = await import("../src/server/db");
  const { AdminUser } = await import("../src/server/models/AdminUser");

  await connectDB();
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await AdminUser.findOne({ email }).lean();
  await AdminUser.updateOne(
    { email },
    { $set: { passwordHash, role: "admin" }, $setOnInsert: { email } },
    { upsert: true },
  );
  console.log(existing ? `Password reset for admin ${email}.` : `Admin ${email} created.`);
  await disconnectDB();
}

main().catch((error) => {
  console.error("create-admin failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
