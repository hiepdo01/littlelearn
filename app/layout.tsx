import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "LittleLearn – Luyện Toán Tiểu Học",
  description:
    "Ứng dụng luyện Toán cho học sinh tiểu học: luyện tập mỗi ngày, tích điểm đổi quà, giáo viên và phụ huynh cùng theo dõi.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full antialiased`}>
      <body className="min-h-full bg-[var(--color-canvas)] font-sans text-[var(--color-ink)]">
        {children}
      </body>
    </html>
  );
}
