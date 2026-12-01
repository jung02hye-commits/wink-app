import "./globals.css";
import PageTracker from "@/components/PageTracker";

export const metadata = {
  title: "WINC · 윙크",
  description: "렌즈 픽업부터 눈 관리까지 — 윙크 리디자인 UT 프로토타입",
  icons: { icon: "/favicon.svg" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&display=swap"
        />
      </head>
      <body>
        <div className="app">
          <PageTracker />
          {children}
        </div>
      </body>
    </html>
  );
}
