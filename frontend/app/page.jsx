"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// 온보딩: 눈을 한 번 깜빡인 뒤 로고가 뜨고 자동으로 홈으로 이동 (Figma TASK 0 · 0-1 ~ 0-4)
export default function Onboarding() {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => router.replace("/home"), 3000);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <main className="onboard" onClick={() => router.replace("/home")}>
      <div className="lashes"><i /><i /><i /></div>
      <div className="blink-eye">
        <div className="iris" />
        <div className="pupil" />
        <div className="hl" />
      </div>
      <div className="brand">WINC</div>
      <div className="slogan">렌즈 픽업부터 눈 관리까지</div>
    </main>
  );
}
