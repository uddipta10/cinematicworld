import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Search } from "@/components/Search";
import { LogDialog, LogButton } from "@/components/LogDialog";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Reelroom",
  description: "Log films and series, watch together, and talk about them with people who care as much as you do.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;800&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="marquee">
          <div className="mtop">
            <Link className="brand" href="/">Reelroom</Link>
            <Search />
            <LogButton className="logbtn" label="+ Log a watch" />
          </div>
          <nav className="tabs" aria-label="Main">
            <Link href="/">Feed</Link>
            <Link href="/discover">Discover</Link>
            <Link href="/clubs">Clubs</Link>
            <Link href="/play">Play</Link>
            {me && <Link href={`/u/${me.handle}`}>Profile</Link>}
          </nav>
        </header>
        <main>{children}</main>
        <LogDialog />
      </body>
    </html>
  );
}
