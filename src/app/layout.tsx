import type { Metadata } from "next";
import { Instrument_Sans, Manrope } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import { STORE } from "@/lib/store";
import "./globals.css";

const display = Manrope({ subsets: ["latin"], variable: "--font-display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: { default: `${STORE.name} | Bathroom accessories & hardware`, template: `%s | ${STORE.name}` },
  description: "Faucets, showers, towel rails, door handles and hardware for homes, builders and contractors.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
