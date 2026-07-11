import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CommandCenterShell } from "@/components/layout/command-center-shell";
import { AuthSessionProvider } from "@/components/auth/session-provider";
import { AppUxProviders } from "@/components/ux/app-providers";
import { ServiceWorkerRegister } from "@/components/mobile/service-worker-register";
import { SkipLink } from "@/components/ux/skip-link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LootFinder — Personal Opportunity Scout",
  description: "Find legal, low-effort value across grants, deals, rebates, and more.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "LootFinder" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SkipLink />
        <AuthSessionProvider>
          <AppUxProviders>
            <ServiceWorkerRegister />
            <CommandCenterShell>{children}</CommandCenterShell>
          </AppUxProviders>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
