import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "AI Team Balancer",
  description: "Аналіз навантаження команди за допомогою штучного інтелекту. Запобігай вигоранню та підвищуй продуктивність.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" className={inter.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
