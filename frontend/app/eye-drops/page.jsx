"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, Loading, Sheet, TabBar, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { clearDraft } from "@/lib/eyeDraft";
import { track } from "@/lib/track";

// 2-8 증상 맞춤 안약 추천 + E-1~3 안약 상세 + P-1~2 약국 상세
export default function EyeDrops() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("wearing"); // wearing | after
  const [drop, setDrop] = useState(null);
  const [pharm, setPharm] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const photo = new URLSearchParams(window.location.search).get("photo");
    api.get(`/eye-drops${photo ? `?photo_id=${photo}` : ""}`).then(setData);
  }, []);

  if (!data) return <Loading />;

  const list = data.drops.filter((d) => (tab === "wearing" ? d.while_wearing : !d.while_wearing));
  const afterBlocked = tab === "after" && data.wearing;

  return (
    <div className="page">
      <BackHeader title="맞춤 안약 추천" />
      <div className="pad">
        <div className="row" style={{ flexWrap: "wrap" }}>
          {data.chips.map((c) => <span key={c} className={`badge ${c.startsWith("충혈") ? "red" : "soft-blue"}`}>{c}</span>)}
        </div>
        <div className="soft xs section" style={{ marginTop: 12, lineHeight: 1.7 }}>
          불편하면 안약보다 <b>렌즈를 먼저 빼는 게 우선</b>이에요.
          {data.wearing ? " 지금은 렌즈를 낀 상태라 ‘착용 중 사용 가능’ 안약만 쓸 수 있어요." : " 지금은 렌즈를 뺀 상태라 두 탭 모두 볼 수 있어요."}
        </div>

        {data.see_doctor && (
          <div className="soft xs section" style={{ marginTop: 10, background: "#ffeef1", color: "#b3263f", lineHeight: 1.7 }}>
            충혈이 높게 나왔어요. 통증이나 시야 흐림이 있거나 충혈이 계속되면 안약보다 <b>안과 진료</b>를 먼저 받아 보세요.
          </div>
        )}

        <div className="tabs2 section" style={{ marginTop: 16 }}>
          <button className={tab === "wearing" ? "on" : ""} onClick={() => setTab("wearing")}>렌즈 착용 중 사용 가능</button>
          <button className={tab === "after" ? "on" : ""} onClick={() => { track("click", "탭 · 렌즈 뺀 뒤 사용"); setTab("after"); }}>렌즈 뺀 뒤 사용</button>
        </div>

        {afterBlocked && (
          <div className="xs" style={{ color: "var(--red)", marginTop: 10 }}>지금은 렌즈를 낀 상태예요. 아래 안약은 렌즈를 뺀 뒤에 써 주세요.</div>
        )}

        <div className="stack" style={{ marginTop: 12 }}>
          {list.map((d, i) => (
            <button key={d.id} className="card" style={{ textAlign: "left", opacity: afterBlocked ? 0.6 : 1 }}
              onClick={() => { track("click", `안약 상세 · ${d.name}`); setDrop(d); }}>
              <div className="row" style={{ alignItems: "flex-start", gap: 12 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {d.image && <img src={d.image} alt="" style={{ width: 60, height: 60, borderRadius: 12, objectFit: "cover", flexShrink: 0 }} />}
                <div style={{ flex: 1 }}>
                  <div className="between">
                    <b>{d.name}</b>
                    {i === 0 && tab === "wearing" && <span className="badge blue">추천</span>}
                  </div>
                  <div className="row" style={{ marginTop: 6, flexWrap: "wrap" }}>
                    {d.tags.map((t) => <span key={t} className={`badge ${t.includes("주의") ? "red" : ""}`}>{t}</span>)}
                  </div>
                </div>
              </div>
              <p className="xs muted" style={{ marginTop: 8, lineHeight: 1.6 }}>{d.summary}</p>
            </button>
          ))}
        </div>

        <div className="section">
          <div className="section-title"><h2>근처 약국</h2></div>
          <div className="stack">
            {data.pharmacies.map((p) => (
              <div key={p.id} className="list-item">
                <div style={{ flex: 1, cursor: "pointer" }} onClick={() => { track("click", `약국 상세 · ${p.name}`); setPharm(p); }}>
                  <div className="bold small">{p.name}</div>
                  <div className="xs muted">{p.distance} · {p.open} · 제품 A {p.stock.A}</div>
                </div>
                <button className="btn outline sm" style={{ width: 72 }}
                  onClick={() => { track("click", `길찾기 · ${p.name}`); setToast(`${p.name}까지 ${p.walk} (UT 버전은 지도 연결 없음)`); }}>길찾기</button>
              </div>
            ))}
          </div>
        </div>
        <p className="xs muted" style={{ margin: "16px 0" }}>제품 정보는 라벨 기준이에요. 구매는 약국에서 약사와 상담 후 할 수 있어요.</p>
        <button className="btn outline" onClick={() => { clearDraft(); router.push("/home"); }}>홈으로</button>
      </div>

      {/* E-1~3 안약 상세 */}
      <Sheet open={!!drop} onClose={() => setDrop(null)}>
        {drop && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {drop.image && <img src={drop.image} alt="" style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 16, marginBottom: 14 }} />}
            <h3>{drop.name}</h3>
            <div className="row" style={{ flexWrap: "wrap", marginTop: -6 }}>
              {drop.tags.map((t) => <span key={t} className={`badge ${t.includes("주의") ? "red" : ""}`}>{t}</span>)}
            </div>
            <div className="card section" style={{ marginTop: 14 }}>
              <div className="kv"><span>이럴 때</span><span style={{ maxWidth: 210, textAlign: "right" }}>{drop.when}</span></div>
              <div className="kv"><span>사용법</span><span style={{ maxWidth: 210, textAlign: "right" }}>{drop.how}</span></div>
              <div className="kv"><span>가격</span><span>{drop.price}</span></div>
            </div>
            <div className="soft section" style={{ marginTop: 12 }}>
              <b className="small">주의</b>
              <ul className="xs muted" style={{ paddingLeft: 16, marginTop: 6, lineHeight: 1.8 }}>
                {!drop.while_wearing && <li style={{ color: "var(--red)" }}>렌즈를 낀 채로 사용하지 마세요</li>}
                {drop.caution.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </div>
            <div className="stack section">
              <button className="btn primary" onClick={() => { track("click", `이 안약 파는 약국 보기 · ${drop.name}`); setPharm(data.pharmacies[0]); setDrop(null); }}>
                근처 약국에서 찾기
              </button>
            </div>
          </>
        )}
      </Sheet>

      {/* P-1~2 약국 상세 */}
      <Sheet open={!!pharm} onClose={() => setPharm(null)}>
        {pharm && (
          <>
            <h3>{pharm.name}</h3>
            <div className="card">
              <div className="kv"><span>거리</span><span>{pharm.distance} · {pharm.walk}</span></div>
              <div className="kv"><span>영업</span><span style={{ color: "var(--green)" }}>{pharm.open}</span></div>
              <div className="kv"><span>주소</span><span>{pharm.address}</span></div>
            </div>
            <div className="card section" style={{ marginTop: 12 }}>
              <b className="small">재고</b>
              {data.drops.map((d) => (
                <div key={d.id} className="kv"><span>{d.name}</span>
                  <span style={{ color: pharm.stock[d.id] === "재고 있음" ? "var(--green)" : "var(--orange)" }}>{pharm.stock[d.id]}</span></div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 16 }}>
              <button className="btn outline" onClick={() => { track("click", `전화 · ${pharm.name}`); setToast("UT 버전은 전화 연결이 되지 않아요"); }}>전화</button>
              <button className="btn primary" onClick={() => { track("click", `길찾기 · ${pharm.name}`); setToast(`${pharm.name}까지 ${pharm.walk} (UT 버전은 지도 연결 없음)`); }}>길찾기</button>
            </div>
          </>
        )}
      </Sheet>
      <Toast message={toast} onDone={() => setToast("")} />
      <TabBar />
    </div>
  );
}
