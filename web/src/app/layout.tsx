import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Smart AI Expense Tracker",
  description: "AI-powered personal finance management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <div className="flex min-h-screen">
          {/* Desktop Sidebar (hidden on mobile) */}
          <Sidebar />

          {/* Main Content Area */}
          <main className="flex-1 w-full md:pl-64 pb-16 md:pb-0">
            {children}
          </main>

          {/* Mobile Bottom Nav (hidden on desktop) */}
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
