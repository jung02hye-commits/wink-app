"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackHeader, LensThumb, Loading, Sheet, Toast } from "@/components/ui";
import { api } from "@/lib/api";
import { md, mdw } from "@/lib/format";
import { track } from "@/lib/track";

// 렌즈 정보 (Figma 1-8) → 개봉 → 1-9 착용 연결 → 1-10 교체일 확인
export default function LensDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [lens, setLens] = useState(null);
  const [openDay, setOpenDay] = useState(0); // 0=오늘, 1=어제
  const [askWear, setAskWear] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    api.get(`/lenses/${id}`).then(setLens);
  }, [id]);

  if (!lens) return <Loading />;

  const today = new Date();
  const dayIso = (n) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const openLens = async () => {
    track("click", `개봉하기 · ${lens.product.name}`);
    try {
      const l = await api.post(`/lenses/${lens.id}/open`, { opened_at: dayIso(openDay) });
      setLens(l);
      setAskWear(true);
    } catch (e) {
      setToast(e.message);
    }
  };

  const wearNow = async () => {
    track("click", "개봉 직후 · 지금 착용 시작");
    try {
      await api.post("/wear/start", { lens_id: lens.id });
      setAskWear(false);
      setDone(true);
    } catch (e) {
      setToast(e.message);
    }
  };

  // 1-10 개봉 완료 · 교체일 확인
  if (done) {
    return (
      <div className="page no-tab">
        <BackHeader title="렌즈 정보" onBack={() => router.push("/home")} />
        <div className="pad">
          <div className="soft small" style={{ background: "#e9f8f1", color: "#1d8a62", fontWeight: 700 }}>✓ 개봉일이 기록됐어요 ({md(lens.opened_at)})</div>
          <div className="row section">
            <LensThumb src={lens.product.image_lens} color={lens.product.color_hex} size={56} />
            <div>
              <div className="bold">{lens.product.name}</div>
              <div className="xs muted">{lens.product.cycle}용 · L {lens.sph_left} / R {lens.sph_right}</div>
            </div>
            <span className="badge soft-blue" style={{ marginLeft: "auto" }}>착용 중</span>
          </div>
          <div className="card section" style={{ textAlign: "center" }}>
            <div className="small muted">교체까지</div>
            <div style={{ fontSize: 34, fontWeight: 800, color: "var(--blue)" }}>D-{lens.d_day}</div>
            <div className="small">교체 예정일 <b>{mdw(lens.replace_at)}</b></div>
            <div className="between xs muted" style={{ marginTop: 14 }}><span>개봉 {md(lens.opened_at)}</span><span>교체 {md(lens.replace_at)}</span></div>
          </div>
          <div className="section stack">
            <div className="kv"><span>교체 3일 전 알려주기</span><span style={{ color: "var(--blue)" }}>켜짐</span></div>
            <div className="kv"><span>여분이 없으면 재픽업 알려주기</span><span style={{ color: "var(--blue)" }}>켜짐</span></div>
          </div>
          <button className="btn primary section" onClick={() => { track("click", "교체일 확인 · 확인"); router.push("/home"); }}>확인</button>
        </div>
        <Toast message={toast} onDone={() => setToast("")} />
      </div>
    );
  }

  return (
    <div className="page no-tab">
      <BackHeader title="렌즈 정보" />
      <div className="pad">
        <div className="row">
          <LensThumb src={lens.product.image_lens} color={lens.product.color_hex} size={64} />
          <div>
            <div className="bold" style={{ fontSize: 18 }}>{lens.product.name}</div>
            <span className={`badge ${lens.status === "사용 중" ? "soft-blue" : ""}`}>{lens.status}</span>
          </div>
        </div>
        <div className="card section">
          <div className="kv"><span>착용 주기</span><span>{lens.product.cycle} ({lens.cycle_days}일)</span></div>
          <div className="kv"><span>도수</span><span>L {lens.sph_left} / R {lens.sph_right}</span></div>
          <div className="kv"><span>그래픽 직경</span><span>{lens.product.graphic_diameter}mm</span></div>
          <div className="kv"><span>수량</span><span>{lens.quantity}쌍</span></div>
          {lens.pickup_date && <div className="kv"><span>픽업</span><span>{md(lens.pickup_date)}{lens.store ? ` · ${lens.store.name}` : ""}</span></div>}
          {lens.opened_at && <div className="kv"><span>개봉</span><span>{md(lens.opened_at)}</span></div>}
          {lens.replace_at && <div className="kv"><span>교체 예정</span><span>{md(lens.replace_at)} {lens.d_day >= 0 ? `(D-${lens.d_day})` : "(교체일 지남)"}</span></div>}
        </div>

        {lens.status === "미개봉" && (
          <div className="section">
            <div className="bold">언제 개봉했나요?</div>
            <div className="chips" style={{ marginTop: 10 }}>
              <button className={`chip ${openDay === 0 ? "on" : ""}`} onClick={() => setOpenDay(0)}>오늘 {md(dayIso(0))}</button>
              <button className={`chip ${openDay === 1 ? "on" : ""}`} onClick={() => setOpenDay(1)}>어제 {md(dayIso(1))}</button>
            </div>
            <p className="xs muted" style={{ marginTop: 8 }}>개봉일 기준으로 교체일이 자동 계산돼요</p>
            <button className="btn primary" style={{ marginTop: 20 }} onClick={openLens}>개봉하기</button>
          </div>
        )}

        {lens.status === "사용 중" && (
          <div className="stack section">
            <Link className="btn primary" href="/wear/start">착용 시작</Link>
            <Link className="btn outline" href="/logs/new">다 썼어요 · 로그 작성</Link>
          </div>
        )}
      </div>

      {/* 1-9 개봉 직후 → 착용 연결 */}
      <Sheet open={askWear} onClose={() => router.push("/home")}>
        <h3>개봉 완료! 오늘 바로 끼나요?</h3>
        <p className="small muted">착용을 시작하면 권장 8시간에 맞춰 알려 드리고, 홈 위젯에 착용 시간이 표시돼요.</p>
        <div className="stack" style={{ marginTop: 18 }}>
          <button className="btn primary" onClick={wearNow}>지금 착용 시작</button>
          <button className="btn outline" onClick={() => { track("click", "개봉 직후 · 나중에"); router.push("/home"); }}>나중에</button>
        </div>
      </Sheet>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
