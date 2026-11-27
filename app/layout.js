import "./globals.css";
import { Hind } from "next/font/google";

const hind = Hind({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"] });

export const metadata = { title: "safVyapar", description: "Daily shop ledger" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={hind.className}>{children}</body>
    </html>
  );
}
