import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { connectDB } from "@/server/db";
import { AdminUser } from "@/server/models/AdminUser";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(1).max(200),
});

// Valid bcrypt hash of a random throwaway string (matches nothing).
const DUMMY_HASH = "$2b$12$W39BGlP9FFUdNDQqwXZmW.mi.srF2shCxsyWY/WYOsNAZIj2luVMu";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) throw new CredentialsSignin();

        await connectDB();
        const user = await AdminUser.findOne({ email: parsed.data.email }).lean();
        // Always run a bcrypt comparison so response timing doesn't reveal
        // whether the email exists.
        const hash = user?.passwordHash ?? DUMMY_HASH;
        const valid = await bcrypt.compare(parsed.data.password, hash);
        if (!user || !valid) throw new CredentialsSignin();

        return { id: String(user._id), email: user.email, role: user.role };
      },
    }),
  ],
});
