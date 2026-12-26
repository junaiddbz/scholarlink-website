import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { PortalHub } from "@/components/portal/portal-hub";

export const metadata: Metadata = {
  title: "Portal",
  description:
    "Access the Scholarlink Tutor Portal or Admin Portal for academy staff and educators.",
};

export default function PortalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#e9eff6] text-slate-900 dark:bg-black dark:text-slate-100">
      <a
        href="#main-content"
        className="skip-link fixed left-4 top-3 z-[100] -translate-y-20 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-accent shadow-lg transition-transform focus:translate-y-0"
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <PortalHub />
      </main>

      <Footer />
    </div>
  );
}
