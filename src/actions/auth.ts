"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export async function login(input: { email: string; password: string }) {
  try {
    await signIn("credentials", {
      email: String(input?.email ?? ""),
      password: String(input?.password ?? ""),
      redirect: false,
    });
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false as const,
        error:
          error.type === "CredentialsSignin" ? "Invalid email or password" : "Sign in failed",
      };
    }
    console.error("[auth] sign in failed", error);
    return { ok: false as const, error: "Sign in failed" };
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
