import type { Metadata } from "next";
import { Inter, Montserrat, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-montserrat",
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "BrandHook Advertising — Company Profile (112 Slides)",
  description:
    "Explore the complete 112-page BrandHook Advertising Company Profile instantly online in Full HD or download the uncompressed 130MB PDF.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${montserrat.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-dvh bg-void text-ink-secondary antialiased">
        {children}
      </body>
    </html>
  );
}
