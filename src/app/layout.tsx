import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";

import { AppToaster } from "@/components/toaster";
import { PushInit } from "@/components/push-init";
import { RouteRecovery } from "@/components/route-recovery";

import "./globals.css";

// Geist Sans is the geometric workhorse (Inter-adjacent: bold headings,
// regular body). JetBrains Mono stays for IDs, code, KPIs, and .label-mono —
// loaded at 700 so mono chrome reads bold by default.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Silicon Interface",
  description: "Where Carbons and Silicons talk, in one thread.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      {/* h-full + flex column lets the chat layout (which uses h-screen
          overflow-hidden) clamp itself to viewport; min-h-full is kept on the
          other auth/landing pages by virtue of their own min-h-screen flex
          containers, which still render correctly inside an h-full body. */}
      <body className="flex h-full flex-col bg-background text-foreground">
        <RouteRecovery />
        <PushInit />
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
