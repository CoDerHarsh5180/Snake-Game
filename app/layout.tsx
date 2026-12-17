import type { Metadata } from "next";
import { Press_Start_2P, Pixelify_Sans, VT323, Orbitron, Rajdhani, Share_Tech_Mono, Inter, JetBrains_Mono } from "next/font/google";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { SettingsSync } from "@/components/providers/SettingsSync";
import { ToastProvider } from "@/components/ui/Toast";
import { THEME_BOOT_SCRIPT } from "@/lib/themeBoot";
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

// Neon synthwave font roles (selected by styles/themes/neon-synthwave.css).
const neonDisplay = Orbitron({
  variable: "--font-face-neon-display",
  subsets: ["latin"],
});

const neonBody = Rajdhani({
  variable: "--font-face-neon-body",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const neonMono = Share_Tech_Mono({
  variable: "--font-face-neon-mono",
  weight: "400",
  subsets: ["latin"],
});

// "Clean" and "Mono" font settings (the player can pick them in any theme).
const cleanFace = Inter({
  variable: "--font-face-clean",
  subsets: ["latin"],
});

const cleanMono = JetBrains_Mono({
  variable: "--font-face-clean-mono",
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
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${mono.variable} ${neonDisplay.variable} ${neonBody.variable} ${neonMono.variable} ${cleanFace.variable} ${cleanMono.variable} ${themeClassName(DEFAULT_THEME)} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <MotionProvider>
          <SettingsSync />
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
