import type { Metadata, Viewport } from "next";
import "@fontsource-variable/big-shoulders/wght.css";
import "@fontsource-variable/familjen-grotesk/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pile-to-peak.vercel.app"),
  title: "Pile to Peak: old boards pick the roof",
  description: "List the old 2x4s you have. Get a roof truss drawn around them, and a cut list to print.",
  openGraph: { type: "website", siteName: "Pile to Peak" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#bfdcf0" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
