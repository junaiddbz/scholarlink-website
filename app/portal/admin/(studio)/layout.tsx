import type { Metadata } from "next";
import { AdminProvider } from "@/components/admin/admin-context";

export const metadata: Metadata = {
  title: "Admin Studio",
};

export default function AdminStudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminProvider>
      <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-black dark:text-slate-100">
        {children}
      </div>
    </AdminProvider>
  );
}
