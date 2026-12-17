import type { Metadata } from "next";
import { Press_Start_2P, Pixelify_Sans, VT323 } from "next/font/google";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { DEFAULT_THEME, themeClassName } from "@/lib/themes";
import "./globals.css";

// Font roles: display (titles, scores), body, mono (numbers).
const display = Press_Start_2P({
  variable: "--font-face-display",
  weight: "400",
  subsets: ["latin"],
});

const body = Pixelify_Sans({
  variable: "--font-face-body",
  subsets: ["latin"],
});

const mono = VT323({
  variable: "--font-face-mono",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Snake",
  description: "A snake game built with Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      className={`${display.variable} ${body.variable} ${mono.variable} ${themeClassName(DEFAULT_THEME)} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
