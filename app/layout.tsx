import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "LINE Community Hub", description: "LINE公式アカウント連携コミュニティシステム" };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="ja"><body>{children}</body></html>; }
