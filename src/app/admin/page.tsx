import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin",
  description: "SiegeStats operations dashboard.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="container py-10">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <p className="mt-2 text-muted-foreground">Provider health, cache stats, and error rates.</p>
      <div className="mt-6">
        <AdminDashboard />
      </div>
    </div>
  );
}
