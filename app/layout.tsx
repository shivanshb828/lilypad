import type { Metadata, Viewport } from "next";
import { Fraunces, Inter_Tight } from "next/font/google";
import "./globals.css";
import { PageTransition, SmoothScroll } from "@/components/motion";
import { ToastProvider } from "@/components/ui/toast";
import { DemoBanner } from "@/components/demo/demo-banner";

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  variable: "--font-fraunces",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Lilypad: verified intern housing with payment protection",
    template: "%s | Lilypad",
  },
  description:
    "Find a verified summer sublet near your internship, or sublet your place to a verified intern. Deposits and rent are held by Lilypad until move-in is confirmed.",
  openGraph: { siteName: "Lilypad", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#FBFAF6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${interTight.variable}`}>
      <body className="flex min-h-svh flex-col">
        <SmoothScroll>
          <ToastProvider>
            <DemoBanner />
            <PageTransition>{children}</PageTransition>
          </ToastProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
