import type {Metadata, Viewport} from "next";
import type {ReactNode} from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import {AuthProvider} from "@/context/AuthContext";
import {AppShell} from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Trimrr — Enterprise URL Shortener, Branded QR Studio & Analytics",
    template: "%s | Trimrr",
  },
  description:
    "Create fast, customizable short URLs with passcode protection, self-destruct click limits, branded QR code styling, and real-time analytics.",
  openGraph: {
    title: "Trimrr — Enterprise URL Platform",
    description:
      "Secure, customize, and track every short link and QR code with sub-15ms redirection.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#4F46E5",
};

export default function RootLayout({children}: {children: ReactNode}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
