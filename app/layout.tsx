import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { DesktopWhatsApp } from "@/components/layout/desktop-whatsapp";
import { JsonLd } from "@/components/layout/json-ld";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_SHORT_NAME,
  SITE_TITLE,
  SITE_URL,
  buildEducationalOrgJsonLd,
} from "@/lib/seo";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const montserrat = localFont({
  src: "./fonts/montserrat-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-montserrat",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#001d3d" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0a08" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_SHORT_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Scholarlink",
    "Scholarlink Online Tutors",
    "online tutoring",
    "online tutoring in Urdu",
    "online tutoring English",
    "online tutoring IGCSE biology",
    "online tutoring mathematics",
    "mathematics online tutoring",
    "online courses for AI",
    "online tutors UK",
    "online tutors GCC",
    "online tutors Canada",
    "O Level online tutoring",
    "A Level online tutoring",
    "IGCSE tutors",
    "IELTS preparation online",
    "online Quran classes",
    "coding courses for students",
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      {
        url: "/assets/brand/favicon-light-96.png",
        media: "(prefers-color-scheme: light)",
        type: "image/png",
        sizes: "96x96",
      },
      {
        url: "/assets/brand/favicon-dark-96.png",
        media: "(prefers-color-scheme: dark)",
        type: "image/png",
        sizes: "96x96",
      },
      {
        url: "/assets/brand/favicon-light.png",
        media: "(prefers-color-scheme: light)",
        type: "image/png",
        sizes: "512x512",
      },
      {
        url: "/assets/brand/favicon-dark.png",
        media: "(prefers-color-scheme: dark)",
        type: "image/png",
        sizes: "512x512",
      },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: SITE_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Scholarlink Online Tutors: Learn Smarter, Build Brighter Futures",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}",
          }}
        />
      </head>
      <body className={`${inter.variable} ${montserrat.variable} font-main antialiased selection:bg-accent/20 selection:text-primary`}>
        <JsonLd data={buildEducationalOrgJsonLd()} />
        <ThemeProvider>
          <ScrollProgress />
          {children}
          <DesktopWhatsApp />
        </ThemeProvider>
      </body>
    </html>
  );
}
