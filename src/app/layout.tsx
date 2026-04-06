import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GrowthMaxxing | Customer Portal",
  description: "Clone viral videos with AI. User acquisition on autopilot.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-zinc-950">{children}</body>
    </html>
  );
}
