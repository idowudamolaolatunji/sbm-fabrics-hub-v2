import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Admin Sign In — SBM Fabrics Hub",
  robots: { index: false },
};

export default function LoginPage() {
  return <LoginForm />;
}
