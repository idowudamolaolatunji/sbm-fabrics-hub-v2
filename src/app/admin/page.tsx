import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ForbiddenError, requireAdmin } from "@/server/require-admin";
import { AdminDashboard, NotAuthorised } from "@/components/admin/admin-dashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin — SBM Fabrics Hub",
  robots: { index: false },
};

export default async function AdminPage() {
  // Middleware already bounced signed-out visitors; double-check server-side.
  const session = await auth();
  if (!session?.user) redirect("/login");

  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof ForbiddenError) return <NotAuthorised />;
    throw error; // e.g. database unreachable -> error boundary
  }

  return <AdminDashboard />;
}
