import type { Metadata } from "next";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import "./globals.css";
import { recordCss } from "../lib/record-view/styles";

export const metadata: Metadata = {
  title: "CRUX — Show how it was made",
  description: "Create an open production declaration, share a CRUX mark and let others inspect the record behind it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB">
      <head>
        {/* One stylesheet for every view of a record: this app, downloads, hosted pages and embeds. */}
        <style id="crux-record-styles" dangerouslySetInnerHTML={{ __html: recordCss }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
