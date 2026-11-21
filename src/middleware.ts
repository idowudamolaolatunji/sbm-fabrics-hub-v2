import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Signed-out visitors hitting /admin are redirected to /login.
// (Admin role is verified again server-side in the page and in every action.)
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/admin/:path*"],
};
