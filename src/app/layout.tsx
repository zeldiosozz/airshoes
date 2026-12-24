import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AiryShoes",
  description: "Shop shoes and sneakers at AiryShoes.",
  icons: { icon: "/sites/bovant/airyshoes-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
