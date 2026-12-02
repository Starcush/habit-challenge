import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "모두 모두 레벨업 챌린지",
  description: "매일 전달받은 참여 현황을 붙여넣어 Day 1~30 기록을 관리하세요.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
