import type { Metadata } from "next";
import "@fontsource/inter-tight/400.css";
import "@fontsource/inter-tight/500.css";
import "@fontsource/inter-tight/600.css";
import "@fontsource/inter-tight/700.css";
import "@fontsource/inter-tight/800.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "CANTHO GREEN EXPO 2027 — Triển lãm Số 3D, AR & Tour 360° Cần Thơ",
  description:
    "Không gian triển lãm số CANTHO GREEN EXPO 2027: Trải nghiệm Cần Thơ qua Tour 360° sống động và khám phá sản phẩm trưng bày 3D, AR kèm thuyết minh âm thanh AI.",
  icons: {
    icon: "/logo_ct.webp",
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('ctge-theme');
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" suppressHydrationWarning className="h-full antialiased scroll-smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
