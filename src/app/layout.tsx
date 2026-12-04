import type { Metadata } from "next";
import { Cairo, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/app/theme-provider";

// خط Cairo — خط التصميم الأساسي (مطابق للمرجع erp.sundspeak.com)
const cairo = Cairo({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "HIGHEND CAR PROTECTION — ERP & CRM",
  description:
    "نظام إدارة متكامل لمراكز العناية بالسيارات — HIGHEND CAR PROTECTION ERP & CRM",
  icons: { icon: "/he-logo.jpeg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${cairo.variable} ${inter.variable} antialiased bg-background text-foreground`}
        style={{ fontFamily: 'var(--font-arabic), var(--font-inter), system-ui, sans-serif' }}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {/* Global HE logo watermark (4% opacity) */}
          <div className="he-watermark" aria-hidden />
          {children}
          <Toaster position="top-center" richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
