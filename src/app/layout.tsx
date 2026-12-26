import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["opsz"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Subtext — meaning beneath the image",
  description: "Upload any image. Receive a powerful, emotionally resonant message crafted just for you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${jetbrains.variable}`}>
      <head><script async src="https://oauth.skoonline.org/sdk/studio-splash.js" data-app="Subtext" />
        <link rel="stylesheet" href="https://oauth.skoonline.org/sdk/studio.css" />
        <script async type="module" src="/studio-footer.mjs" />
        <script async type="module" src="/studio-header.mjs" />
      </head>
      <body className="min-h-screen antialiased flex flex-col items-center">{children}</body>
    </html>
  );
}

