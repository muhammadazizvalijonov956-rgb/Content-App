import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "ContentApp — Editorial 2D Short-Form Video Studio",
  description:
    "Write an idea, direct scenes with AI, and render crisp 9:16 short-form videos directly in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
    >
      
      <body className="bg-canvas text-ink font-sans antialiased selection:bg-accent/30 selection:text-ink">
        {children}
        <Analytics />
      </body>
    </html>
  );
}