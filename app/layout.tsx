import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Mock Test",
  description: "AI-generated mock tests with timer and summary",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900">
        <div className="max-w-3xl mx-auto p-6">{children}</div>
      </body>
    </html>
  );
}
