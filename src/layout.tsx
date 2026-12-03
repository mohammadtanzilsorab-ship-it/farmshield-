import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FarmShield AI 2.0 — Predict. Protect. Preserve.",
  description:
    "AI-powered crop health monitoring and decision-support platform. Detect crop diseases, understand field conditions, and act on evidence-backed advisories.",
  keywords: [
    "FarmShield",
    "crop disease detection",
    "AI agriculture",
    "plant pathology",
    "MobileNetV3",
    "PlantVillage",
    "Indian agriculture",
    "KVK",
    "ICAR",
  ],
  authors: [{ name: "FarmShield AI Team" }],
  openGraph: {
    title: "FarmShield AI 2.0",
    description: "Predict. Protect. Preserve.",
    siteName: "FarmShield AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FarmShield AI 2.0",
    description: "Predict. Protect. Preserve.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
