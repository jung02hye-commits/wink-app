"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";

// 화면 이동을 UT 기록으로 남긴다
export default function PageTracker() {
  const path = usePathname();
  useEffect(() => {
    track("page_view", path);
  }, [path]);
  return null;
}
