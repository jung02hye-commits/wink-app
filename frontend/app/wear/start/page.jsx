"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, LensThumb, Loading, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { track } from "@/lib/track";

// 착용 시작 (Figma 2-2 착용 시작 시트)
export default function WearStart() {
  const router = useRouter();
  const [lenses, setLenses] = useState(null);
  const [lensId, setLensId] = useState(null);
  const [mode, setMode] = useState("now");
  const [time, setTime] = useState("09:00");
  const [toast, setToast] = useState("");

  useEffect(() => {
    api.get("/wear/current").then((cur) => {
      if (cur) router.replace("/wear/timer");
    });
    api.get("/lenses").then((ls) => {
      const usable = ls.filter((l) => l.status !== "사용 완료");
      setLenses(usable);
      if (usable[0]) setLensId(usable[0].id);
    });
  }, [router]);

  const start = async () => {
    let started_at = null;
    if (mode === "manual") {
      const [h, m] = time.split(":").map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      if (d.getTime() > Date.now()) {
        setToast("지금보다 이후 시간은 선택할 수 없어요");
        return;
      }
      started_at = d.toISOString();
    }
    track("click", `착용 시작 · ${mode === "now" ? "현재 시각" : time}`);
    try {
      await api.post("/wear/start", { lens_id: lensId, started_at });
      router.replace("/wear/timer");
    } catch (e) {
      setToast(e.message);
    }
  };

  if (!lenses) return <Loading />;

  return (
    <div className="page no-tab">
      <BackHeader title="착용 시작" />
      <div className="pad">
        <div className="bold">오늘 낄 렌즈</div>
        <div className="stack" style={{ marginTop: 10 }}>
          {lenses.length === 0 && <p className="small muted">보관함에 렌즈가 없어요. 스토어에서 픽업 예약을 해 보세요.</p>}
          {lenses.map((l) => (
            <button key={l.id} className="list-item" onClick={() => setLensId(l.id)}
              style={{ borderColor: lensId === l.id ? "var(--blue)" : undefined, borderWidth: lensId === l.id ? 2 : 1 }}>
              <LensThumb src={l.product.image_lens} color={l.product.color_hex} size={44} />
              <div>
                <div className="small bold">{l.product.name} · {l.product.cycle}</div>
                <div className="xs muted">{l.status === "사용 중" ? `사용 중 · 교체까지 D-${Math.max(l.d_day ?? 0, 0)}` : `미개봉 · ${l.quantity}쌍 남음`}</div>
              </div>
              {lensId === l.id && <span className="chev" style={{ color: "var(--blue)" }}>✓</span>}
            </button>
          ))}
        </div>

        <div className="bold section">언제 꼈나요?</div>
        <div className="chips" style={{ marginTop: 10 }}>
          <button className={`chip ${mode === "now" ? "on" : ""}`} onClick={() => setMode("now")}>현재 시각</button>
          <button className={`chip ${mode === "manual" ? "on" : ""}`} onClick={() => setMode("manual")}>직접 입력</button>
        </div>
        {mode === "manual" && (
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
            style={{ marginTop: 12, height: 48, width: "100%", borderRadius: 12, border: "1px solid var(--line)", padding: "0 14px", fontSize: 16 }} />
        )}
        <p className="xs muted" style={{ marginTop: 10 }}>정확하지 않아도 괜찮아요. 대략적인 시간으로 시작해요.</p>
        <button className="btn primary section" disabled={!lensId} onClick={start}>착용 시작</button>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
