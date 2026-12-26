import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Portal",
    template: "%s | Scholarlink Portal",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
