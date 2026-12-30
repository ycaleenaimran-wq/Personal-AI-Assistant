
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyAI — Neural Intelligence",
  description: "Your personal AI intelligence workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
