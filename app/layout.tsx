import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { getSiteUrl } from "@/lib/site-url";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

export const metadata: Metadata = {
  icons: { icon: "/icon.svg" },
  metadataBase: new URL(getSiteUrl()),
  title: "Cycle Works — Service scheduling for bike shops",
  description:
    "Turn Lightspeed Retail work orders into a clear service schedule for your entire workshop.",
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          forcedTheme="light"
          disableTransitionOnChange
        >
          {children}
          <Toaster timeout={0} />
        </ThemeProvider>
      </body>
    </html>
  );
}
