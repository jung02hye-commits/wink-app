"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/lib/track";

const TABS = [
  { href: "/home", label: "홈", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/store", label: "스토어", icon: "M5 8h14l-1 12H6L5 8zm4 0a3 3 0 0 1 6 0" },
  { href: "/record", label: "기록", icon: "M6 4h12a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm3 7c1 1.5 5 1.5 6 0M9 2v4m6-4v4" },
  { href: "/my", label: "마이윙크", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9c0-4 3-6 7-6s7 2 7 6" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar">
      {TABS.map((t) => {
        const on = path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={on ? "on" : ""}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={t.icon} />
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BackHeader({ title, right, onBack, hideHome = false }) {
  const router = useRouter();
  return (
    <div className="topbar">
      <div className="header">
        <button className="back" aria-label="뒤로" onClick={onBack || (() => router.back())}>‹</button>
        <h1>{title}</h1>
        {right}
        {/* 하단 탭이 없는 화면에서도 홈으로 바로 */}
        {!hideHome && (
          <Link href="/home" className="icon-btn" aria-label="홈으로" onClick={() => track("click", `헤더 홈 버튼 · ${title}`)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1C30" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
            </svg>
          </Link>
        )}
      </div>
    </div>
  );
}

export function Sheet({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="dim" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        {children}
      </div>
    </div>
  );
}

export function LensThumb({ color = "#8A5B3A", size = 52, fluid = false, src = null }) {
  const [broken, setBroken] = useState(false);
  const r = size * 0.22;
  if (src && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" onError={() => setBroken(true)} className="thumb"
        style={{ ...(fluid ? { width: "100%", aspectRatio: "1" } : { width: size, height: size }), objectFit: "cover", display: "block" }} />
    );
  }
  return (
    <div className="thumb" style={fluid ? { width: "100%", aspectRatio: "1" } : { width: size, height: size }}>
      <svg width={size * 0.8} height={size * 0.6} viewBox="0 0 80 60">
        {[[26, 30], [54, 26]].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r > 14 ? 16 : 15} fill="#fff" opacity="0.8" />
            <circle cx={cx} cy={cy} r="12" fill="none" stroke={color} strokeWidth="6" opacity="0.9" />
            <circle cx={cx} cy={cy} r="5" fill="#fff" opacity="0.6" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 1800);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return <div className="toast">{message}</div>;
}

export function Loading() {
  return <div className="pad muted small" style={{ padding: 40, textAlign: "center" }}>불러오는 중…</div>;
}

export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function EyeIcon({ state = "rest", size = 44 }) {
  // 위젯 눈 캐릭터: rest(감은 눈) / ok / soon / over
  const bg = { rest: "#c9cdfb", ok: "#bfeedd", soon: "#ffe1b0", over: "#ffc6d0" }[state];
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.26, background: bg, display: "grid", placeItems: "center", flexShrink: 0 }}>
      <svg width={size * 0.75} height={size * 0.75} viewBox="0 0 96 96">
        {state === "rest" ? (
          <g stroke="#2A2C55" strokeWidth="5" strokeLinecap="round" fill="none">
            <path d="M19 46c19 15 39 15 58 0" />
            <path d="M30 57l-4 7M48 60v8M66 57l4 7" />
          </g>
        ) : (
          <g>
            <path d="M14 50c22-22 45-22 67 0-22 22-45 22-67 0z" fill="#fff" stroke="#2A2C55" strokeWidth="4.5" />
            <circle cx="48" cy="50" r="15" fill="#8A5B3A" />
            <circle cx="48" cy="50" r="7" fill="#2A2C55" />
            <circle cx="53" cy="45" r="3.5" fill="#fff" />
            {state === "over" && <path d="M22 50h8M66 50h8" stroke="#F0506E" strokeWidth="2" />}
          </g>
        )}
      </svg>
    </div>
  );
}
