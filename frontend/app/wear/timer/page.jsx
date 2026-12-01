"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, Loading, Toast, useNow } from "@/components/ui";
import { api } from "@/lib/api";
import { hhmm, hm, wearState } from "@/lib/format";
import { track } from "@/lib/track";

// 착용 타이머 (Figma 2-3)
export default function WearTimer() {
  const router = useRouter();
  const [s, setS] = useState(undefined);
  const [toast, setToast] = useState("");
  const now = useNow(10000);

  useEffect(() => {
    api.get("/wear/current").then(setS);
  }, []);

  if (s === undefined) return <Loading />;
  if (s === null) {
    return (
      <div className="page no-tab">
        <BackHeader title="오늘 착용" />
        <div className="pad" style={{ textAlign: "center", paddingTop: 60 }}>
          <p className="muted">착용 중인 렌즈가 없어요</p>
          <Link className="btn primary section" href="/wear/start">착용 시작</Link>
        </div>
      </div>
    );
  }

  const minutes = Math.max(0, Math.floor((now - new Date(s.started_at).getTime()) / 60000));
  const st = wearState(minutes, s.recommended_hours);
  const left = s.recommended_hours * 60 - minutes;
  const R = 96;
  const C = 2 * Math.PI * R;

  const end = async () => {
    track("click", "타이머 · 착용 종료");
    try {
      const done = await api.post("/wear/end");
      router.push(`/eye-check?session=${done.id}`);
    } catch (e) {
      setToast(e.message);
    }
  };

  return (
    <div className="page no-tab">
      <BackHeader title="오늘 착용" onBack={() => router.push("/home")} />
      <div className="pad">
        <div className="ring">
          <svg width="220" height="220">
            <circle cx="110" cy="110" r={R} stroke="#eceef5" strokeWidth="16" fill="none" />
            <circle cx="110" cy="110" r={R} stroke={st.color} strokeWidth="16" fill="none" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, st.ratio))} />
          </svg>
          <div className="center">
            <div style={{ fontSize: 30, fontWeight: 800 }}>{hm(minutes)}</div>
            <div className="xs muted">권장 {s.recommended_hours}시간 중</div>
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <span className="badge" style={{ background: st.color, color: "#fff", height: 28, padding: "0 12px", fontSize: 13 }}>
            {st.label} · {left > 0 ? `${hm(left)} 남음` : `${hm(-left)} 초과`}
          </span>
        </div>
        <div className="legend" style={{ justifyContent: "center", marginTop: 14 }}>
          <span style={{ "--c": "var(--green)" }}>여유 ~70%</span>
          <span style={{ "--c": "var(--orange)" }}>곧 빼기 70~100%</span>
          <span style={{ "--c": "var(--red)" }}>초과 100%~</span>
        </div>
        <div className="card section">
          <div className="kv"><span>착용 시작</span><span>오늘 {hhmm(s.started_at)}</span></div>
          <div className="kv"><span>렌즈</span><span>{s.lens.product.name} · D-{Math.max(s.lens.d_day ?? 0, 0)}</span></div>
          <div className="kv"><span>권장 착용 시간</span><span>{s.recommended_hours}시간 ({s.lens.product.cycle}용 기준)</span></div>
        </div>
        <button className="btn primary section" onClick={end}>착용 종료</button>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
