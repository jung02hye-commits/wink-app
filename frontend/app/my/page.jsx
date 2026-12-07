"use client";

import { useEffect, useState } from "react";
import { Loading, TabBar, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { mdw, powerLine } from "@/lib/format";
import { getTester, setTester } from "@/lib/track";

// 마이윙크 (Figma B-4) + UT 진행 도구
export default function My() {
  const [me, setMe] = useState(null);
  const [name, setName] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    api.get("/me").then(setMe);
    setName(getTester());
  }, []);

  const reset = async () => {
    if (!window.confirm("모든 기록을 처음 상태로 되돌릴까요? (다음 참여자 테스트 전에 사용)")) return;
    await api.post("/ut/reset");
    setToast("테스트 데이터를 초기화했어요");
    api.get("/me").then(setMe);
  };

  if (!me) return <Loading />;

  return (
    <div className="page">
      <div className="topbar"><div className="header" style={{ paddingLeft: 20 }}><h1>마이윙크</h1></div></div>
      <div className="pad">
        <div className="row">
          <div style={{ width: 52, height: 52, borderRadius: 26, background: "var(--blue-soft)", display: "grid", placeItems: "center", fontSize: 22 }}>👤</div>
          <div>
            <div className="bold" style={{ fontSize: 18 }}>{me.name} 님</div>
            <div className="xs muted">WINC 멤버 · {me.store_name}</div>
          </div>
        </div>
        <div className="soft section" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", textAlign: "center" }}>
          {Object.entries(me.stats).map(([k, v]) => (
            <div key={k}><div className="bold" style={{ fontSize: 18 }}>{v}</div><div className="xs muted">{k}</div></div>
          ))}
        </div>

        <div className="section">
          <div className="section-title"><h2>예약 내역</h2></div>
          <div className="stack">
            {me.reservations.map((r) => (
              <div key={r.id} className="card">
                <div className="between"><span className="badge soft-blue">{r.status}</span><span className="xs muted">{mdw(r.pickup_date)} 픽업</span></div>
                <div className="small bold" style={{ marginTop: 8 }}>{r.product.name} · {r.quantity}쌍 · {r.store.name}</div>
                <div className="xs muted">{powerLine(r)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card section">
          <div className="between">
            <b className="small">내 눈 정보</b>
            <a className="xs" style={{ color: "var(--blue)" }} href="/my/eye">수정</a>
          </div>
          <div className="kv" style={{ marginTop: 6 }}><span>도수</span><span>{powerLine(me.eye)}</span></div>
          <p className="xs muted">예약할 때 이 도수가 자동으로 채워져요.</p>
          <div className="kv"><span>눈 색 · 톤</span><span>{me.eye.eye_color} · {me.eye.tone}</span></div>
          <div className="kv"><span>착용 기록</span><span>{me.eye.note}</span></div>
        </div>

        {/* UT 진행자용 */}
        <div className="section" style={{ border: "1.5px dashed var(--line)", borderRadius: 16, padding: 16 }}>
          <b className="small">🧪 UT 도구 (진행자용)</b>
          <p className="xs muted" style={{ margin: "4px 0 10px" }}>참여자 이름을 넣으면 화면 이동 · 클릭 기록이 그 이름으로 저장돼요.</p>
          <div className="row">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="참여자 이름 (예: P1 김OO)"
              style={{ flex: 1, height: 40, borderRadius: 10, border: "1px solid var(--line)", padding: "0 12px", fontSize: 14 }} />
            <button className="btn blue sm" style={{ width: 64 }} onClick={() => { setTester(name.trim()); setToast("참여자를 저장했어요"); }}>저장</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
            <a className="btn outline sm" href="/api/ut/events.csv">기록 CSV 받기</a>
            <button className="btn outline sm" onClick={reset}>데이터 초기화</button>
          </div>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
      <TabBar />
    </div>
  );
}
